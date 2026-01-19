const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
require("dotenv").config();

const log = (message, data = {}) => {
  console.log(message, JSON.stringify(data, null, 2));
};

const generateToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.ACCESS_TOKEN_SECRET,
    { expiresIn: process.env.ACCESS_TOKEN_EXPIRATION_TIME || "1h" }
  );
};


const signup = async (req, res) => {

  try {
    const { firstName, lastName, userType, email, phoneNumber, password } = req.body;

    if (!firstName || !lastName ||!userType || !email || !phoneNumber || !password) {
      return res.status(400).json({
        success: false,
        message: "First name, last name, userType, email, phone number, and password are required",
      });
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: "Email already exists",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const newUser = new User({
      firstName,
      lastName,
      phoneNumber,
      userType,
      email,
      password: hashedPassword,
    });

    await newUser.save();

    // Generate JWT
    const token = generateToken(newUser._id);

    const response = {
      success: true,
      message: "Signup successful",
      token,
      User: {
        _id: newUser._id,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        userType: newUser.userType,
        phoneNumber: newUser.phoneNumber,
        email: newUser.email,
      },
    };

    res.status(200).json(response);

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error during signup",
      error: error.message,
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate Input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Validate password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid password",
      });
    }

    // Generate token
    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        userType: user.userType,
        phoneNumber: user.phoneNumber,
        email: user.email,
      },
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error during login",
      error: error.message,
    });
  }
};

module.exports = {
  signup,
  login,
};
