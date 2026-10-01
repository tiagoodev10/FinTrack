
const UserService = require("../services/UserService");

class UserController {

    // POST /users
    async create(req, res) {
        try {
            const user = await UserService.create(req.body);

            return res.status(201).json(user);

        } catch (error) {
            return res.status(400).json({
                message: error.message
            });
        }
    }


    // GET /users
    async findAll(req, res) {
        try {
            const users = await UserService.findAll();

            return res.status(200).json(users);

        } catch (error) {
            return res.status(500).json({
                message: error.message
            });
        }
    }


    // GET /users/:id
    async findOne(req, res) {
        try {
            const { id } = req.params;

            const user = await UserService.findOne(id);

            return res.status(200).json(user);

        } catch (error) {
            return res.status(404).json({
                message: error.message
            });
        }
    }


    // PUT /users/:id
    async update(req, res) {
        try {
            const { id } = req.params;

            const user = await UserService.update(id, req.body);

            return res.status(200).json(user);

        } catch (error) {
            return res.status(400).json({
                message: error.message
            });
        }
    }


    // DELETE /users/:id
    async delete(req, res) {
        try {
            const { id } = req.params;

            await UserService.delete(id);

            return res.status(204).send();

        } catch (error) {
            return res.status(404).json({
                message: error.message
            });
        }
    }
}

class UserService {
     async create({name, email, password}) {
        //Validation User Input
        const existingUser= await User.findOne({ email });
        if (existingUser) {
            throw new Error('Conta existente com este email');
        }
        //Encrypt Password
        const passwordhash = await bcrypt.hash(password, 10);
        //Create User
        const User = await User.create ({name, email,password: passwordhash});
        return User;

        // No return Password
        const userresponse =  user.toJSON();
        delete userresponse.password;
        return userresponse;
    }
    //READ ALL
    async findAll() {
        const users = await User.findALL();
        exclude: ['password'];

        if (!users){
            throw new Error('Usuários não encontrados');
        }
        return users;
    }
   //READ ONE
    async findOne(id) {
        const user = await User.findByPk(id, {
            attributes: { exclude: ['password'] }
        });
        if (!user) {
            throw new Error('Usuário não encontrado');
        }
        return user;
    }
    //UPDATE
     async update(id, {name, email, password}) {
        const user = await User.findByPk(id);
        if (!user) {
            throw new Error('Usuário não encontrado');
            if ( email && email !== user.email) {
                const existingUser = await User.findOne({ where: { email } });
                if (existingUser) {
                    throw new Error('Conta existente com este email');
                }
            }
        }
  if(name) user.name = name;

    // Encrypt Password
    if(password) {
        const passwordhash = await bcrypt.hash(password, 10);
        user.password = passwordhash;
    }
    await user.save();
    return user;
}
  //DELETE 
  async Delete(id) {
    const user = await User.findByPk(id);
    if (!user) {
        throw new Error('Usuário não encontrado');
    }
    await user.destroy();
}
}

 module.exports = new UserController();
