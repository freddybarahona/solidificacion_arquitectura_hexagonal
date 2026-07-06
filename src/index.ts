// ==============================================================================================================
// DATOS DE ESCUCHA (BOOTSTRAP) (CONFIGURACION DEL SERVIDOR)
// ==============================================================================================================

import express from "express";

const app = express();

app.use(express.json());

app.listen(3000, () => {
    console.log("Servidor iniciado");
});

// ==============================================================================================================
// ADAPTERS (ROUTES) 1 (DONDE CAEN LOS REQUEST)
// ==============================================================================================================

// Adaptador HTTP de entrada
// Conecta Express con el Controller

app.post(
    "/users",
    asyncHandler(
        (req:User, res:User) => controller.create(req, res)
    )
);

app.get(
    "/users",
    asyncHandler(
        (req:User, res:User) => controller.list(req, res)
    )
);

app.use(errorHandlerMiddleware);

// ========================
// ADAPTERS (MIDDLEWARES)
// ========================

function asyncHandler(fn: any){

    return (
        req: any,
        res: any,
        next: any
    ) => {

        Promise
            .resolve(
                fn(req, res, next)
            )
            .catch(next);

    };
}

function errorHandlerMiddleware(
    error: any,
    req: any,
    res: any,
    next: any
){
    return res.status(400).json({
        success: false,
        message: error.message
    });
}

// ==============================================================================================================
// ADAPTERS (CONTROLLER) 2 (DONDE SE ATRAPAN LOS DATOS DE LA REQUEST)
// ==============================================================================================================

class UserController{

    constructor(
        private createUserUseCase: CreateUserUseCase,
        private listUserUseCase: ListUsersUseCase
    ){}

    async create(req: any, res: any){

        const { name, email } = req.body;

        const user =
            await this.createUserUseCase.execute(
                name,
                email
            );

        return res.status(201).json(user);
    }

    async list(req: any, res: any){

        const users = await this.listUserUseCase.execute();

        return res.json(users);
    }
}


// ==============================================================================================================
// APPLICATION 3 (FILTRO DONDE SE VERIFICA QUE LOS DATOS ATRAPADOS SON CORRECTOS)
// ==============================================================================================================

class CreateUserUseCase {

    constructor(
        private repository: IUserRepository
    ){}

    async execute(name: string, email: string){

        if(!name) {
            throw new Error("Nombre requerido");
        }

        if(!email) {
            throw new Error("email requerido");
        }

        return this.repository.create({
            name,
            email
        });
    }
}

class ListUsersUseCase {

    constructor(
        private repository: IUserRepository
    ){}

    async execute(){
        return this.repository.findAll();
    }
}

// ==============================================================================================================
// INFRASTRUCTURE 4
// ==============================================================================================================

//Simulacion de base de datos
const database: User[] = [];

// el promise es como el task en C# sin el no
// funciona el async, si no pones el Promise<>
// no funcionara el async porque es la promesa
// de que no retornara nada hasta que encuentre
// lo que busca

//Implementacion del repositorio
class UserRepository implements IUserRepository{

    async create(user: Omit<User, "id">): Promise<User> {

        const newUser: User ={
            id: database.length + 1,
            ...user //esto llama y usa el parametro
        }

        database.push(newUser);

        return newUser;
    }

    async findAll(): Promise<User[]> {
        return database;
    }
}

// ==============================================================================================================
// COMPOSITION ROOT
// ==============================================================================================================

// Aqui se conectan todas las piezas
// (Inyeccion de dependencias)

const repository = new UserRepository();

const createUserUseCase =
    new CreateUserUseCase(repository);

const listUsersUseCase =
    new ListUsersUseCase(repository);

const controller =
    new UserController(
        createUserUseCase,
        listUsersUseCase
    );

//=====================
// DOMAIN
//=====================

//entidad
type User ={
    id: number,
    name: string,
    email: string
}

//Puerto (contrato)
interface IUserRepository {
    create (user:Omit<User, "id">):Promise<User>;
    findAll(): Promise<User[]>;
}

/**
 * Flujo de ejecución exitoso:
 *
 * POSTMAN
 *    ↓
 * ROUTE
 *    ↓
 * ASYNC HANDLER
 *    ↓
 * CONTROLLER
 *    ↓
 * USE CASE
 *    ↓
 * REPOSITORY
 *    ↓
 * DATABASE
 *
 *
 * Flujo cuando ocurre un error:
 *
 * POSTMAN
 *    ↓
 * ROUTE
 *    ↓
 * ASYNC HANDLER
 *    ↓
 * CONTROLLER
 *    ↓
 * USE CASE
 *    ↓
 * throw Error(...)
 *    ↓
 * ASYNC HANDLER
 *    ↓
 * ERROR HANDLER MIDDLEWARE
 *    ↓
 * JSON DE ERROR
 */