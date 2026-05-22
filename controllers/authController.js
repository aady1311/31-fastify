const User = require("../models/user.js");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");

exports.register = async (request, reply) => {
  try {
    const { name, email, password, country } = request.body;
    const hasedPassword = await bcrypt.hash(password, 12);
    const user = new User({ name, email, password: hasedPassword, country });
    await user.save();
    reply.code(201).send({ message: "user registered successfully" });
  } catch (err) {
    request.log.error(err);
    return reply.internalServerError("An error occurred during registration.");
  }
};

exports.login = async (request, reply) => {
  try {
    const { email, password } = request.body;
    const user = await User.findOne({ email });
    if (!user) {
      return reply.code(400).send({ message: "Invalid email or password" });
    }

    //validate the password

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return reply.code(400).send({ message: "Invalid email or password" });
    }
    const token = request.server.jwt.sign({ id: user._id }, { expiresIn: "1h" });
    reply.send({ token });
  } catch (err) {
    request.log.error(err);
    return reply.internalServerError("An error occurred during login.");
  }
};

exports.forgotPassword = async(request, reply) => {
    try {
        const {email} = request.body
        const user = await User.findOne({email})
        if(!user){
            // Avoid user enumeration by sending a generic success response
            request.log.info(`Password reset attempted for non-existent user: ${email}`);
            return reply.send({ message: "If a user with that email exists, a password reset link has been sent." });
        }
        const resetToken = crypto.randomBytes(32).toString("hex")
        const hashedToken = crypto
          .createHash("sha256")
          .update(resetToken)
          .digest("hex");

        const resetPasswordExpire = Date.now() + 10 * 60 * 1000;

        user.resetPasswordToken = resetToken
        user.resetPasswordToken = hashedToken
        user.resetPasswordExpiry = resetPasswordExpire

        await user.save({validateBeforeSave: false});

        // In a real application, this URL would be sent via email.
        const resetUrl = `http://localhost:${request.server.config.PORT}/api/auth/reset-password/${resetToken}`

        reply.send({resetUrl})

    } catch (err) {
      request.log.error(err);
      return reply.internalServerError("An error occurred while processing the forgot password request.");
    }
}

exports.resetPassword = async(request, reply) => {
    const resetToken = request.params.token
    const {newPassword} = request.body
    
    const hashedToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    const user = await User.findOne({
        resetPasswordToken: resetToken,
        resetPasswordToken: hashedToken,
        resetPasswordExpiry: { $gt: Date.now() },
    })

    if(!user){
        return reply.badRequest("Invalid or expired password reset token")
    }

    //hash the password
    const hasedPassword = await bcrypt.hash(newPassword, 12)
    user.password = hasedPassword
    user.resetPasswordToken = undefined
    user.resetPasswordExpiry = undefined
    try {
      //hash the password
      const hasedPassword = await bcrypt.hash(newPassword, 12)
      user.password = hasedPassword
      user.resetPasswordToken = undefined
      user.resetPasswordExpiry = undefined

    await user.save();
      await user.save();

    reply.send({message: "password reset successful"})
      reply.send({message: "password reset successful"})
    } catch (err) {
      request.log.error(err);
      return reply.internalServerError("An error occurred while resetting the password.");
    }
}

exports.logout = async(request, reply) => {
    //JWT are stateless, use strategy like referesh token or blacklist token for more
    reply.send({message: "User logged out"})
}