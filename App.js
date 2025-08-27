import React, { useState, useEffect } from 'react';
import axios from 'axios';

// Base URL for the backend API
// Updated to use a relative path, as the environment will handle the proxy
const API_URL = '/api';

// --- Auth Utilities ---
const setAuthToken = (token) => {
  if (token) {
    axios.defaults.headers.common['x-auth-token'] = token;
  } else {
    delete axios.defaults.headers.common['x-auth-token'];
  }
};

const loginUser = async ({ email, password }) => {
  const config = { headers: { 'Content-Type': 'application/json' } };
  const body = JSON.stringify({ email, password });
  const res = await axios.post(`${API_URL}/auth`, body, config);
  localStorage.setItem('token', res.data.token);
  setAuthToken(res.data.token);
  return res.data;
};

const registerUser = async ({ name, email, password }) => {
  const config = { headers: { 'Content-Type': 'application/json' } };
  const body = JSON.stringify({ name, email, password });
  const res = await axios.post(`${API_URL}/users`, body, config);
  localStorage.setItem('token', res.data.token);
  setAuthToken(res.data.token);
  return res.data;
};

const loadUser = async () => {
  if (localStorage.token) {
    setAuthToken(localStorage.token);
    try {
      const res = await axios.get(`${API_URL}/auth`);
      return { user: res.data, token: localStorage.token };
    } catch (err) {
      console.error(err);
      localStorage.removeItem('token');
      return { user: null, token: null };
    }
  }
  return { user: null, token: null };
};

// --- Routing & Page Components ---
const Home = ({ setCurrentPage, setBlogId, auth, blogs }) => {
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric'
    });
  };

  const truncateText = (htmlContent, length) => {
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = htmlContent;
    const plainText = tempDiv.textContent || tempDiv.innerText || "";
    if (plainText.length <= length) return plainText;
    return plainText.substring(0, length) + '...';
  };

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-4xl font-bold text-gray-800 mb-6 text-center">Recent Blogs</h1>
      {auth.isAuthenticated && (
        <button
          onClick={() => setCurrentPage('create-blog')}
          className="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2 px-4 rounded-full shadow-md transition duration-300 transform hover:scale-105 mb-6 block mx-auto"
        >
          Create New Blog
        </button>
      )}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
        {blogs.length > 0 ? (
          blogs.map((blog) => (
            <div
              key={blog._id}
              className="bg-white rounded-xl shadow-lg hover:shadow-xl transition-shadow duration-300 cursor-pointer overflow-hidden transform hover:-translate-y-2 transition-transform"
              onClick={() => {
                setBlogId(blog._id);
                setCurrentPage('view-blog');
              }}
            >
              <div className="p-6">
                <h2 className="text-2xl font-bold text-gray-800 mb-2 truncate">{blog.title}</h2>
                <div className="text-gray-600 mb-4 text-sm">
                  <span className="font-semibold">By:</span> {blog.author?.name || 'Unknown'}
                  <span className="mx-2">|</span>
                  <span className="font-semibold">Date:</span> {formatDate(blog.date)}
                </div>
                <p className="text-gray-700 text-base mb-4 line-clamp-3" dangerouslySetInnerHTML={{ __html: truncateText(blog.content, 150) }}></p>
                <div className="flex justify-between items-center text-sm font-medium text-gray-500">
                  <span className="flex items-center space-x-1">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
                    </svg>
                    <span>{blog.likes.length} Likes</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-500" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M2 5a2 2 0 012-2h12a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V5z" />
                      <path d="M12 15a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                      <path d="M12 15a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" clipRule="evenodd" />
                      <path d="M4 17a2 2 0 002 2h10a2 2 0 002-2v-2a2 2 0 00-2-2H6a2 2 0 00-2 2v2z" />
                    </svg>
                    <span>{blog.comments.length} Comments</span>
                  </span>
                </div>
              </div>
            </div>
          ))
        ) : (
          <p className="text-gray-500 text-center col-span-full">No blogs available. Be the first to create one!</p>
        )}
      </div>
    </div>
  );
};

const Login = ({ setCurrentPage, setAuth }) => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const { email, password } = formData;

  const onChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      await loginUser({ email, password });
      const authData = await loadUser();
      setAuth(authData);
      setCurrentPage('home');
    } catch (err) {
      console.error(err);
      // alert('Login failed. Please check your credentials.');
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <div className="bg-white p-8 rounded-lg shadow-lg w-full max-w-md">
        <h1 className="text-3xl font-bold text-center mb-6">Login</h1>
        <form onSubmit={onSubmit}>
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-semibold mb-2">Email</label>
            <input
              type="email"
              placeholder="Enter your email"
              name="email"
              value={email}
              onChange={onChange}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              required
            />
          </div>
          <div className="mb-6">
            <label className="block text-gray-700 text-sm font-semibold mb-2">Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              name="password"
              value={password}
              onChange={onChange}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              minLength="6"
              required
            />
          </div>
          <button
            type="submit"
            className="w-full bg-purple-600 text-white py-2 rounded-lg font-semibold hover:bg-purple-700 transition duration-300"
          >
            Login
          </button>
        </form>
        <p className="mt-4 text-center text-gray-600">
          Don't have an account?{' '}
          <button onClick={() => setCurrentPage('register')} className="text-purple-600 hover:underline">
            Register
          </button>
        </p>
      </div>
    </div>
  );
};

const Register = ({ setCurrentPage, setAuth }) => {
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const { name, email, password } = formData;

  const onChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      await registerUser({ name, email, password });
      const authData = await loadUser();
      setAuth(authData);
      setCurrentPage('home');
    } catch (err) {
      console.error(err);
      // alert('Registration failed. Please try again.');
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <div className="bg-white p-8 rounded-lg shadow-lg w-full max-w-md">
        <h1 className="text-3xl font-bold text-center mb-6">Register</h1>
        <form onSubmit={onSubmit}>
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-semibold mb-2">Name</label>
            <input
              type="text"
              placeholder="Your name"
              name="name"
              value={name}
              onChange={onChange}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              required
            />
          </div>
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-semibold mb-2">Email</label>
            <input
              type="email"
              placeholder="Your email"
              name="email"
              value={email}
              onChange={onChange}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              required
            />
          </div>
          <div className="mb-6">
            <label className="block text-gray-700 text-sm font-semibold mb-2">Password</label>
            <input
              type="password"
              placeholder="Choose a password"
              name="password"
              value={password}
              onChange={onChange}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              minLength="6"
              required
            />
          </div>
          <button
            type="submit"
            className="w-full bg-purple-600 text-white py-2 rounded-lg font-semibold hover:bg-purple-700 transition duration-300"
          >
            Register
          </button>
        </form>
        <p className="mt-4 text-center text-gray-600">
          Already have an account?{' '}
          <button onClick={() => setCurrentPage('login')} className="text-purple-600 hover:underline">
            Login
          </button>
        </p>
      </div>
    </div>
  );
};

const CreateBlog = ({ setCurrentPage, blogId, isEditing, auth }) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const renderQuill = () => {
    // This is a workaround since react-quill cannot be directly imported in this environment.
    // In a real project, you would use a proper rich text editor.
    return (
      <div className="bg-white border rounded-lg">
        <div className="p-2 border-b border-gray-200 bg-gray-100 flex items-center justify-between">
          <span className="text-sm text-gray-500">
            **Note:** Rich text editor features are not available in this demo.
          </span>
        </div>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Start writing your blog here..."
          className="w-full h-80 p-4 resize-none focus:outline-none"
        ></textarea>
      </div>
    );
  };

  useEffect(() => {
    if (isEditing && blogId) {
      const fetchBlog = async () => {
        try {
          const res = await axios.get(`${API_URL}/blogs/${blogId}`);
          setTitle(res.data.title);
          setContent(res.data.content);
        } catch (err) {
          console.error(err);
        }
      };
      fetchBlog();
    } else {
      setTitle('');
      setContent('');
    }
  }, [blogId, isEditing]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const blogData = { title, content };
    try {
      if (isEditing) {
        await axios.put(`${API_URL}/blogs/${blogId}`, blogData);
        alert('Blog updated successfully!');
      } else {
        await axios.post(`${API_URL}/blogs`, blogData);
        alert('Blog created successfully!');
      }
      setCurrentPage('home');
    } catch (err) {
      console.error(err);
      // alert('Failed to save blog. Please try again.');
    }
  };

  if (!auth.isAuthenticated) {
    setCurrentPage('login');
    return null;
  }

  return (
    <div className="container mx-auto p-6 bg-white rounded-xl shadow-lg mt-8">
      <h1 className="text-3xl font-bold text-center mb-6">{isEditing ? 'Edit Blog' : 'Create a New Blog'}</h1>
      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label className="block text-gray-700 text-sm font-bold mb-2">Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter blog title"
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:ring-2 focus:ring-purple-500"
            required
          />
        </div>
        <div className="mb-4">
          <label className="block text-gray-700 text-sm font-bold mb-2">Content</label>
          {renderQuill()}
        </div>
        <div className="flex justify-end space-x-4 mt-12">
          <button
            type="button"
            onClick={() => setCurrentPage('home')}
            className="bg-gray-400 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-full transition duration-300"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded-full transition duration-300"
          >
            {isEditing ? 'Update Blog' : 'Publish Blog'}
          </button>
        </div>
      </form>
    </div>
  );
};

const ViewBlog = ({ setCurrentPage, blogId, setIsEditing, auth, blogs, setBlogs }) => {
  const [blog, setBlog] = useState(null);
  const [commentText, setCommentText] = useState('');

  const fetchBlog = async () => {
    try {
      console.log('Fetching blog with ID:', blogId);
      const res = await axios.get(`${API_URL}/blogs/${blogId}`);
      setBlog(res.data);
      console.log('Blog fetched successfully:', res.data);
    } catch (err) {
      console.error('Error fetching blog:', err);
    }
  };

  useEffect(() => {
    fetchBlog();
  }, [blogId, auth.user]);

  const handleLike = async () => {
    if (!auth.isAuthenticated) {
      alert('Please log in to like a blog.');
      return;
    }
    try {
      if (blog.likes.includes(auth.user._id)) {
        await axios.put(`${API_URL}/blogs/unlike/${blogId}`);
      } else {
        await axios.put(`${API_URL}/blogs/like/${blogId}`);
      }
      fetchBlog();
    } catch (err) {
      console.error(err);
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!auth.isAuthenticated) {
      alert('Please log in to comment.');
      return;
    }
    try {
      await axios.post(`${API_URL}/blogs/comment/${blogId}`, { text: commentText });
      setCommentText('');
      fetchBlog();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this blog?')) {
      try {
        await axios.delete(`${API_URL}/blogs/${blogId}`);
        alert('Blog deleted successfully!');
        setBlogs(blogs.filter(blog => blog._id !== blogId));
        setCurrentPage('home');
      } catch (err) {
        console.error(err);
        // alert('Failed to delete blog.');
      }
    }
  };

  if (!blog) return <div className="text-center mt-20 text-gray-600">Loading...</div>;

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  const isLiked = auth.isAuthenticated && blog.likes.includes(auth.user._id);

  return (
    <div className="container mx-auto p-6 bg-white rounded-xl shadow-lg mt-8">
      <div className="flex justify-between items-center mb-6">
        <button
          onClick={() => setCurrentPage('home')}
          className="bg-gray-400 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-full transition duration-300"
        >
          &larr; Back to Blogs
        </button>
        {auth.isAuthenticated && auth.user._id === blog.author?._id && (
          <div className="space-x-2">
            <button
              onClick={() => {
                setIsEditing(true);
                setCurrentPage('create-blog');
              }}
              className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-4 rounded-full transition duration-300"
            >
              Edit
            </button>
            <button
              onClick={handleDelete}
              className="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded-full transition duration-300"
            >
              Delete
            </button>
          </div>
        )}
      </div>
      <h1 className="text-4xl font-extrabold text-gray-900 mb-2">{blog.title}</h1>
      <p className="text-gray-600 mb-6 text-sm">
        <span className="font-semibold">By:</span> {blog.author?.name || 'Unknown'}
        <span className="mx-2">|</span>
        <span className="font-semibold">Date:</span> {formatDate(blog.date)}
      </p>

      <div className="prose lg:prose-xl max-w-none">
        <div dangerouslySetInnerHTML={{ __html: blog.content }} />
      </div>

      <div className="mt-8 pt-4 border-t border-gray-200">
        <div className="flex items-center space-x-4 mb-6">
          <button
            onClick={handleLike}
            className={`flex items-center space-x-2 p-2 rounded-full transition duration-300 ${isLiked ? 'bg-red-500 text-white' : 'bg-gray-200 text-gray-700 hover:bg-red-200 hover:text-red-600'}`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
            </svg>
            <span>{blog.likes.length} Likes</span>
          </button>
        </div>

        <h3 className="text-xl font-bold mb-4">Comments ({blog.comments.length})</h3>
        {auth.isAuthenticated && (
          <form onSubmit={handleComment} className="mb-6">
            <textarea
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Add a comment..."
              className="w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 resize-y"
              rows="3"
              required
            ></textarea>
            <button
              type="submit"
              className="mt-2 bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded-full transition duration-300"
            >
              Post Comment
            </button>
          </form>
        )}

        {blog.comments.length > 0 ? (
          <div className="space-y-4">
            {blog.comments.map((comment, index) => (
              <div key={index} className="bg-gray-100 p-4 rounded-lg">
                <p className="font-bold text-gray-800">{comment.user?.name || 'Unknown'}</p>
                <p className="text-gray-700 mt-1">{comment.text}</p>
                <p className="text-xs text-gray-500 mt-2">
                  {formatDate(comment.date)}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500">No comments yet. Be the first to comment!</p>
        )}
      </div>
    </div>
  );
};

const Profile = ({ setCurrentPage, auth, blogs, setBlogs }) => {
  const [userBlogs, setUserBlogs] = useState([]);

  useEffect(() => {
    if (auth.isAuthenticated && blogs) {
      setUserBlogs(blogs.filter(blog => blog.author?._id === auth.user._id));
    }
  }, [auth, blogs]);

  if (!auth.isAuthenticated) {
    setCurrentPage('login');
    return null;
  }

  const handleDelete = async (blogId) => {
    if (window.confirm('Are you sure you want to delete this blog?')) {
      try {
        await axios.delete(`${API_URL}/blogs/${blogId}`);
        alert('Blog deleted successfully!');
        setBlogs(blogs.filter(blog => blog._id !== blogId));
        setUserBlogs(userBlogs.filter(blog => blog._id !== blogId));
      } catch (err) {
        console.error(err);
        // alert('Failed to delete blog.');
      }
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric'
    });
  };

  return (
    <div className="container mx-auto p-6 bg-white rounded-xl shadow-lg mt-8">
      <h1 className="text-3xl font-bold text-center mb-6">Profile</h1>
      <p className="text-center text-lg text-gray-700">Welcome, <span className="font-semibold">{auth.user.name}</span>!</p>
      <p className="text-center text-sm text-gray-500 mb-8">{auth.user.email}</p>

      <div className="border-t border-gray-200 pt-6">
        <h2 className="text-2xl font-bold mb-4">Your Blogs</h2>
        {userBlogs.length > 0 ? (
          <div className="space-y-4">
            {userBlogs.map((blog) => (
              <div key={blog._id} className="bg-gray-100 p-4 rounded-lg flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-semibold">{blog.title}</h3>
                  <p className="text-sm text-gray-500">Published on {formatDate(blog.date)}</p>
                </div>
                <div className="space-x-2">
                  <button
                    onClick={() => {
                      setCurrentPage('view-blog');
                      // Note: This won't work correctly with the current state management for editing
                      // as it needs a separate state. For simplicity, we just navigate to view.
                    }}
                    className="bg-blue-500 hover:bg-blue-600 text-white py-1 px-3 rounded-full text-sm transition duration-300"
                  >
                    View
                  </button>
                  <button
                    onClick={() => handleDelete(blog._id)}
                    className="bg-red-500 hover:bg-red-600 text-white py-1 px-3 rounded-full text-sm transition duration-300"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-center">You haven't created any blogs yet.</p>
        )}
      </div>
    </div>
  );
};

// --- Main App Component ---
function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [blogId, setBlogId] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [auth, setAuth] = useState({ user: null, token: null, isAuthenticated: false, loading: true });
  const [blogs, setBlogs] = useState([]);

  useEffect(() => {
    console.log('App initialization effect running.');
    const fetchAuth = async () => {
      const authData = await loadUser();
      setAuth({ ...authData, isAuthenticated: !!authData.user, loading: false });
      console.log('Authentication state loaded:', authData);
    };

    const fetchBlogs = async () => {
      try {
        console.log('Fetching all blogs...');
        const res = await axios.get(`${API_URL}/blogs`);
        setBlogs(res.data);
        console.log('Blogs fetched successfully:', res.data);
      } catch (err) {
        console.error('Error fetching blogs:', err);
      }
    };
    
    fetchAuth();
    fetchBlogs();
  }, []);

  useEffect(() => {
    const fetchBlogs = async () => {
      try {
        console.log('Navigating to home page, fetching blogs...');
        const res = await axios.get(`${API_URL}/blogs`);
        setBlogs(res.data);
        console.log('Blogs fetched successfully:', res.data);
      } catch (err) {
        console.error('Error fetching blogs:', err);
      }
    };
    if (currentPage === 'home') {
      fetchBlogs();
    }
  }, [currentPage]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    setAuth({ user: null, token: null, isAuthenticated: false, loading: false });
    setCurrentPage('home');
    console.log('User logged out.');
  };

  const getPage = () => {
    switch (currentPage) {
      case 'home':
        return <Home setCurrentPage={setCurrentPage} setBlogId={setBlogId} auth={auth} blogs={blogs} />;
      case 'login':
        return <Login setCurrentPage={setCurrentPage} setAuth={setAuth} />;
      case 'register':
        return <Register setCurrentPage={setCurrentPage} setAuth={setAuth} />;
      case 'create-blog':
        return <CreateBlog setCurrentPage={setCurrentPage} blogId={blogId} isEditing={isEditing} auth={auth} />;
      case 'view-blog':
        return <ViewBlog setCurrentPage={setCurrentPage} blogId={blogId} setIsEditing={setIsEditing} auth={auth} blogs={blogs} setBlogs={setBlogs} />;
      case 'profile':
        return <Profile setCurrentPage={setCurrentPage} auth={auth} blogs={blogs} setBlogs={setBlogs} />;
      default:
        return <Home setCurrentPage={setCurrentPage} setBlogId={setBlogId} auth={auth} blogs={blogs} />;
    }
  };

  if (auth.loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-xl text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="bg-gray-100 min-h-screen">
      <nav className="bg-white shadow-lg py-4 px-6 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center space-x-4">
          <button onClick={() => setCurrentPage('home')} className="text-purple-600 text-2xl font-bold hover:text-purple-800 transition-colors duration-300">
            PlatformA Blog
          </button>
        </div>
        <div className="flex items-center space-x-4">
          <button
            onClick={() => setCurrentPage('home')}
            className="text-gray-600 hover:text-purple-600 transition-colors duration-300"
          >
            Home
          </button>
          {auth.isAuthenticated ? (
            <>
              <button
                onClick={() => {
                  setBlogId(null);
                  setIsEditing(false);
                  setCurrentPage('create-blog');
                }}
                className="hidden md:inline-block bg-purple-600 text-white py-2 px-4 rounded-full font-semibold hover:bg-purple-700 transition duration-300"
              >
                New Blog
              </button>
              <button
                onClick={() => setCurrentPage('profile')}
                className="text-gray-600 hover:text-purple-600 transition-colors duration-300"
              >
                Profile
              </button>
              <button
                onClick={handleLogout}
                className="text-gray-600 hover:text-red-500 transition-colors duration-300"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setCurrentPage('login')}
                className="text-gray-600 hover:text-purple-600 transition-colors duration-300"
              >
                Login
              </button>
              <button
                onClick={() => setCurrentPage('register')}
                className="text-gray-600 hover:text-purple-600 transition-colors duration-300"
              >
                Register
              </button>
            </>
          )}
        </div>
      </nav>
      <main className="p-4 md:p-8">
        {getPage()}
      </main>
    </div>
  );
}

export default App;
