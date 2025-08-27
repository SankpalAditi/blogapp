// This file contains all the backend code for a full-stack blogging application.
// For a production-ready application, you would split this code into
// separate files for models, routes, controllers, and middleware.

const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const cors = require('cors');
require('dotenv').config();

const app = express();

// --- Middleware ---
app.use(express.json());
app.use(cors());

// --- Database Connection ---
mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
.then(() => console.log('MongoDB connected'))
.catch(err => console.error('MongoDB connection error:', err));

// --- Mongoose Models ---

// User Model
const UserSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    date: { type: Date, default: Date.now }
});

const User = mongoose.model('user', UserSchema);

// Blog Model
const BlogSchema = new mongoose.Schema({
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'user' },
    title: { type: String, required: true },
    content: { type: String, required: true },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'user' }],
    comments: [{
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'user' },
        text: { type: String, required: true },
        date: { type: Date, default: Date.now }
    }],
    date: { type: Date, default: Date.now }
});

const Blog = mongoose.model('blog', BlogSchema);

// --- JWT Middleware ---
function auth(req, res, next) {
    const token = req.header('x-auth-token');
    if (!token) {
        return res.status(401).json({ msg: 'No token, authorization denied' });
    }
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded.user;
        next();
    } catch (e) {
        res.status(401).json({ msg: 'Token is not valid' });
    }
}

// --- API Routes ---

// @route   POST api/users
// @desc    Register new user
app.post('/api/users', async (req, res) => {
    const { name, email, password } = req.body;
    try {
        let user = await User.findOne({ email });
        if (user) {
            return res.status(400).json({ msg: 'User already exists' });
        }
        user = new User({ name, email, password });
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(password, salt);
        await user.save();
        const payload = { user: { id: user.id } };
        jwt.sign(
            payload,
            process.env.JWT_SECRET,
            { expiresIn: '1h' },
            (err, token) => {
                if (err) throw err;
                res.json({ token });
            }
        );
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// @route   POST api/auth
// @desc    Authenticate user & get token
app.post('/api/auth', async (req, res) => {
    const { email, password } = req.body;
    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ msg: 'Invalid Credentials' });
        }
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ msg: 'Invalid Credentials' });
        }
        const payload = { user: { id: user.id } };
        jwt.sign(
            payload,
            process.env.JWT_SECRET,
            { expiresIn: '1h' },
            (err, token) => {
                if (err) throw err;
                res.json({ token });
            }
        );
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// @route   GET api/auth
// @desc    Get user by token
app.get('/api/auth', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        res.json(user);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// --- Blog Routes ---

// @route   POST api/blogs
// @desc    Create a blog
app.post('/api/blogs', auth, async (req, res) => {
    const { title, content } = req.body;
    try {
        const newBlog = new Blog({
            title,
            content,
            author: req.user.id
        });
        const blog = await newBlog.save();
        res.json(blog);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// @route   GET api/blogs
// @desc    Get all blogs
app.get('/api/blogs', async (req, res) => {
    try {
        const blogs = await Blog.find()
            .populate('author', ['name'])
            .sort({ date: -1 });
        res.json(blogs);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// @route   GET api/blogs/:id
// @desc    Get blog by ID
app.get('/api/blogs/:id', async (req, res) => {
    try {
        const blog = await Blog.findById(req.params.id)
            .populate('author', ['name'])
            .populate('comments.user', ['name']);
        if (!blog) {
            return res.status(404).json({ msg: 'Blog not found' });
        }
        res.json(blog);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// @route   GET api/blogs/user/:id
// @desc    Get all blogs for a specific user
app.get('/api/blogs/user/:id', async (req, res) => {
    try {
        const blogs = await Blog.find({ author: req.params.id })
            .populate('author', ['name'])
            .sort({ date: -1 });
        res.json(blogs);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// @route   PUT api/blogs/:id
// @desc    Update a blog
app.put('/api/blogs/:id', auth, async (req, res) => {
    const { title, content } = req.body;
    try {
        let blog = await Blog.findById(req.params.id);
        if (!blog) {
            return res.status(404).json({ msg: 'Blog not found' });
        }
        // Check user ownership
        if (blog.author.toString() !== req.user.id) {
            return res.status(401).json({ msg: 'User not authorized' });
        }
        blog.title = title;
        blog.content = content;
        await blog.save();
        res.json(blog);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// @route   DELETE api/blogs/:id
// @desc    Delete a blog
app.delete('/api/blogs/:id', auth, async (req, res) => {
    try {
        const blog = await Blog.findById(req.params.id);
        if (!blog) {
            return res.status(404).json({ msg: 'Blog not found' });
        }
        // Check user ownership
        if (blog.author.toString() !== req.user.id) {
            return res.status(401).json({ msg: 'User not authorized' });
        }
        await Blog.deleteOne({ _id: req.params.id });
        res.json({ msg: 'Blog removed' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// @route   PUT api/blogs/like/:id
// @desc    Like a blog
app.put('/api/blogs/like/:id', auth, async (req, res) => {
    try {
        const blog = await Blog.findById(req.params.id);
        // Check if the blog has already been liked
        if (blog.likes.some(like => like.toString() === req.user.id)) {
            return res.status(400).json({ msg: 'Blog already liked' });
        }
        blog.likes.unshift(req.user.id);
        await blog.save();
        res.json(blog.likes);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// @route   PUT api/blogs/unlike/:id
// @desc    Unlike a blog
app.put('/api/blogs/unlike/:id', auth, async (req, res) => {
    try {
        const blog = await Blog.findById(req.params.id);
        // Check if the blog has not yet been liked
        if (!blog.likes.some(like => like.toString() === req.user.id)) {
            return res.status(400).json({ msg: 'Blog has not yet been liked' });
        }
        // Get remove index
        const removeIndex = blog.likes.map(like => like.toString()).indexOf(req.user.id);
        blog.likes.splice(removeIndex, 1);
        await blog.save();
        res.json(blog.likes);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

// @route   POST api/blogs/comment/:id
// @desc    Comment on a blog
app.post('/api/blogs/comment/:id', auth, async (req, res) => {
    try {
        const blog = await Blog.findById(req.params.id);
        const newComment = {
            text: req.body.text,
            user: req.user.id
        };
        blog.comments.unshift(newComment);
        await blog.save();
        res.json(blog.comments);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
