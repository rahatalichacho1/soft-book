# Soft Book 🌟

[![GitHub issues](https://img.shields.io/github/issues/rahatalichacho1/soft-book)](https://github.com/rahatalichacho1/soft-book/issues)
[![GitHub stars](https://img.shields.io/github/stars/rahatalichacho1/soft-book)](https://github.com/rahatalichacho1/soft-book/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/rahatalichacho1/soft-book)](https://github.com/rahatalichacho1/soft-book/network)

---

## 🔹 About Soft Book

**Soft Book** is an interactive web application designed to simplify your daily note-taking and entertainment tracking. With Soft Book, you can:  

- 📌 **Add Notes**: Keep track of your ideas, book summaries, or movie reviews in the Note Pad section.  
- 🔑 **User Authentication**: Secure login system (currently under improvement, see “Bug & Contribution” section).  
- 💻 **Frontend & Backend Integration**: Experience a full-stack application ready for modern web development practices.  
- 🌐 **Accessible Anywhere**: Use your browser to log in, create notes, and organize your content.  

---

## 🔹 Features

1. **Note Pad Section**:  
   - Add, edit, and delete notes  
   - Organize notes by category: Movies, Books, Ideas, etc.  

2. **User Authentication (Login/Sign Up)**:  
   - Secure login system  
   - Currently, the login button has a bug (not responding).  

3. **Backend Integration**:  
   - Built using Python + FastAPI  
   - Connects seamlessly with frontend  

4. **Frontend Interface**:  
   - Smooth and intuitive UI  
   - Designed to be responsive on desktop and mobile  

5. **AI-Enhanced Features (Planned)**:  
   - Auto-suggestions for notes  
   - Smart categorization  

---

## 🔹 Known Bug & Contribution Opportunity

🚨 **Login Button Not Working**  

- The login button is currently non-functional.  
- Anyone who can **fix the bug, make the login run locally, and upload a working version** can contribute.  
- I’m willing to offer **$5 reward** for a working fix.  

---

## 🔹 Getting Started

### Clone the Repository
```bash
git clone https://github.com/rahatalichacho1/soft-book.git
cd soft-book
setup-backend
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
