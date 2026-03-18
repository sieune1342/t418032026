var express = require("express");
var router = express.Router();
let userController = require('../controllers/users')
let bcrypt = require('bcrypt')
let { ChangePasswordValidator, validatedResult } = require('../utils/validateHandler')
let jwt = require('jsonwebtoken')
const { PRIVATE_KEY } = require('../utils/jwtHandler');
let userModel = require("../schemas/users");
let fs = require('fs');
const { CheckLogin } = require("../utils/authHandler");

router.post('/register', async function (req, res, next) {
    try {
        let { username, password, email } = req.body;
        let newUser = await userController.CreateAnUser(
            username, password, email, "69a1d1cadfe816dbaed91ebe"
        )
        res.send(newUser)
    } catch (error) {
        res.status(404).send(error.message)
    }

})

router.post(
    '/change-password',
    CheckLogin,
    ChangePasswordValidator,
    validatedResult,
    async function (req, res) {
        let { oldPassword, newPassword } = req.body;

        let user = await userModel.findById(req.user._id);
        if (!user) {
            return res.status(404).send({ message: "user not found" });
        }

        let isMatch = bcrypt.compareSync(oldPassword, user.password);
        if (!isMatch) {
            return res.status(400).send({
                message: "old password khong dung"
            });
        }

        
        user.password = newPassword;
        await user.save();

        res.send({
            message: "doi mat khau thanh cong"
        });
    }
);


router.post('/login', async function (req, res, next) {
    try {
        let { username, password } = req.body;
        let user = await userController.GetAnUserByUsername(username);
        if (!user) {
            res.status(404).send({
                message: "thong tin dang nhap sai"
            })
            return;
        }
        if (user.lockTime > Date.now()) {
            res.status(404).send({
                message: "ban dang bi ban"
            })
            return
        }
        if (bcrypt.compareSync(password, user.password)) {
            loginCount = 0;
            await user.save()
            let token = jwt.sign(
                { id: user._id },
                PRIVATE_KEY,
                {
                    algorithm: 'RS256',
                    expiresIn: '1h'
                }
            );
            res.send(token)
        } else {
            user.loginCount++;
            if (user.loginCount == 3) {
                user.loginCount = 0;
                user.lockTime = Date.now() + 3600 * 1000
            }
            await user.save()
            res.status(404).send({
                message: "thong tin dang nhap sai"
            })
        }
    } catch (error) {
        res.status(404).send({
            message: error.message
        })
    }

})
router.get('/me', CheckLogin, function (req, res, next) {
    res.send(req.user)
})




module.exports = router;