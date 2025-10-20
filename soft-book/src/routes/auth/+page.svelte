<script>
  import { goto } from '$app/navigation'; // <-- IMPORTED
  import { signInWithGoogle, signUpWithEmail, signInWithEmail } from '$lib/firebase';

  let mode = 'signin';
  let email = '';
  let password = '';
  let name = '';
  let loading = false;
  let error = '';

  async function handleGoogleSignIn() {
    loading = true;
    error = '';
    try {
      const result = await signInWithGoogle();
      
      if (result.success) {
        console.log('✅ Google sign-in success');
        await goto('/'); // <-- FIX: Explicitly navigate on success
      } else {
        error = result.error || 'Google sign-in failed';
        loading = false;
      }
    } catch (err) {
      console.error('❌ Error:', err);
      error = err.message || 'Google sign-in failed';
      loading = false;
    }
  }

  async function handleEmailAuth() {
    if (!email || !password) {
      error = 'Email and password are required!';
      return;
    }
    
    if (mode === 'signup' && !name) {
      error = 'Name is required for sign up!';
      return;
    }

    loading = true;
    error = '';

    try {
      console.log(`🔵 ${mode} clicked`);
      let result;
      
      if (mode === 'signup') {
        result = await signUpWithEmail(email, password, name);
      } else {
        result = await signInWithEmail(email, password);
      }

      if (result.success) {
        console.log('✅ Email auth success');
        await goto('/'); // <-- FIX: Explicitly navigate on success
      } else {
        error = result.error || 'Authentication failed';
        loading = false;
      }
    } catch (err) {
      console.error('❌ Error:', err);
      error = err.message || 'Authentication failed';
      loading = false;
    }
  }

  function toggleMode() {
    mode = mode === 'signin' ? 'signup' : 'signin';
    error = '';
  }
</script>


<svelte:head>
  <title>{mode === 'signin' ? 'Sign In' : 'Sign Up'} - AI Notebook</title>
</svelte:head>

<main class="auth-container">
  <div class="auth-background">
    <div class="gradient-orb orb-1"></div>
    <div class="gradient-orb orb-2"></div>
    <div class="gradient-orb orb-3"></div>
  </div>

  <div class="auth-card">
    <div class="auth-header">
      <div class="logo">
        <span class="logo-icon">📚</span>
        <h1>AI Notebook</h1>
      </div>
      <p class="tagline">Smart learning ka naya tareeqa</p>
    </div>

    <div class="auth-body">
      <div class="tab-switcher">
        <button 
          class="tab-btn" 
          class:active={mode === 'signin'}
          on:click={() => mode = 'signin'}
        >
          Sign In
        </button>
        <button 
          class="tab-btn" 
          class:active={mode === 'signup'}
          on:click={() => mode = 'signup'}
        >
          Sign Up
        </button>
      </div>

      {#if error}
        <div class="error-message">
          <span>⚠️</span>
          <p>{error}</p>
        </div>
      {/if}

      <form on:submit|preventDefault={handleEmailAuth}>
        {#if mode === 'signup'}
          <div class="input-group">
            <label for="name">
              <span class="icon">👤</span>
              Aapka Naam
            </label>
            <input
              type="text"
              id="name"
              bind:value={name}
              placeholder="Muhammad Ali"
              disabled={loading}
            />
          </div>
        {/if}

        <div class="input-group">
          <label for="email">
            <span class="icon">📧</span>
            Email Address
          </label>
          <input
            type="email"
            id="email"
            bind:value={email}
            placeholder="your@email.com"
            disabled={loading}
          />
        </div>

        <div class="input-group">
          <label for="password">
            <span class="icon">🔒</span>
            Password
          </label>
          <input
            type="password"
            id="password"
            bind:value={password}
            placeholder="••••••••"
            disabled={loading}
          />
        </div>

        <button 
          type="submit" 
          class="btn-primary"
          disabled={loading}
        >
          {#if loading}
            <span class="spinner"></span>
            Loading...
          {:else}
            {mode === 'signin' ? '🚀 Sign In' : '✨ Create Account'}
          {/if}
        </button>
      </form>

      <div class="divider">
        <span>ya</span>
      </div>

      <button 
        class="btn-google"
        on:click={handleGoogleSignIn}
        disabled={loading}
      >
        <svg width="18" height="18" viewBox="0 0 18 18">
          <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"/>
          <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z"/>
          <path fill="#FBBC05" d="M3.964 10.707c-.18-.54-.282-1.117-.282-1.707s.102-1.167.282-1.707V4.961H.957C.347 6.175 0 7.55 0 9s.348 2.825.957 4.039l3.007-2.332z"/>
          <path fill="#EA4335" d="M9 3.582c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.961L3.964 7.29C4.672 5.163 6.656 3.582 9 3.582z"/>
        </svg>
        Continue with Google
      </button>

      <p class="footer-text">
        {#if mode === 'signin'}
          Naye user ho? <button class="link-btn" on:click={toggleMode}>Sign Up karein</button>
        {:else}
          Pehle se account hai? <button class="link-btn" on:click={toggleMode}>Sign In karein</button>
        {/if}
      </p>
    </div>
  </div>

  <div class="features-section">
    <h3>✨ Features</h3>
    <div class="feature-list">
      <div class="feature-item">
        <span>🤖</span>
        <p>AI-powered study assistant</p>
      </div>
      <div class="feature-item">
        <span>📝</span>
        <p>Smart note-taking</p>
      </div>
      <div class="feature-item">
        <span>👥</span>
        <p>Group study collaboration</p>
      </div>
      <div class="feature-item">
        <span>⭐</span>
        <p>Premium features available</p>
      </div>
    </div>
  </div>
</main>

<style>
  :global(body) {
    margin: 0;
    padding: 0;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    background: #0a0e1a;
  }

  .auth-container {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 2rem;
    position: relative;
  }

  .auth-background {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    pointer-events: none;
    z-index: 0;
  }

  .gradient-orb {
    position: absolute;
    border-radius: 50%;
    filter: blur(80px);
    opacity: 0.3;
    animation: float 20s infinite ease-in-out;
  }

  .orb-1 {
    width: 400px;
    height: 400px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    top: -10%;
    left: -10%;
  }

  .orb-2 {
    width: 500px;
    height: 500px;
    background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
    bottom: -10%;
    right: -10%;
    animation-delay: 5s;
  }

  .orb-3 {
    width: 350px;
    height: 350px;
    background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
    top: 40%;
    left: 50%;
    animation-delay: 10s;
  }

  @keyframes float {
    0%, 100% { transform: translate(0, 0) scale(1); }
    25% { transform: translate(30px, -30px) scale(1.1); }
    50% { transform: translate(-20px, 20px) scale(0.9); }
    75% { transform: translate(20px, 30px) scale(1.05); }
  }

  .auth-card {
    background: rgba(255, 255, 255, 0.05);
    backdrop-filter: blur(20px);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 24px;
    padding: 3rem;
    width: 100%;
    max-width: 450px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
    position: relative;
    z-index: 1;
  }

  .auth-header {
    text-align: center;
    margin-bottom: 2rem;
  }

  .logo {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    margin-bottom: 0.5rem;
  }

  .logo-icon {
    font-size: 2.5rem;
  }

  .logo h1 {
    color: #fff;
    font-size: 2rem;
    margin: 0;
    font-weight: 700;
  }

  .tagline {
    color: rgba(255, 255, 255, 0.7);
    font-size: 0.95rem;
    margin: 0;
  }

  .tab-switcher {
    display: flex;
    gap: 0.5rem;
    background: rgba(255, 255, 255, 0.05);
    padding: 0.25rem;
    border-radius: 12px;
    margin-bottom: 1.5rem;
  }

  .tab-btn {
    flex: 1;
    padding: 0.75rem;
    background: transparent;
    border: none;
    color: rgba(255, 255, 255, 0.6);
    font-size: 0.95rem;
    font-weight: 600;
    border-radius: 10px;
    cursor: pointer;
    transition: all 0.3s ease;
  }

  .tab-btn.active {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: #fff;
  }

  .error-message {
    background: rgba(239, 68, 68, 0.1);
    border: 1px solid rgba(239, 68, 68, 0.3);
    border-radius: 12px;
    padding: 1rem;
    margin-bottom: 1.5rem;
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  .error-message span {
    font-size: 1.25rem;
  }

  .error-message p {
    margin: 0;
    color: #fca5a5;
    font-size: 0.9rem;
  }

  .input-group {
    margin-bottom: 1.25rem;
  }

  .input-group label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    color: rgba(255, 255, 255, 0.9);
    font-size: 0.9rem;
    font-weight: 500;
    margin-bottom: 0.5rem;
  }

  .input-group .icon {
    font-size: 1.1rem;
  }

  .input-group input {
    width: 100%;
    padding: 0.875rem 1rem;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 12px;
    color: #fff;
    font-size: 0.95rem;
    transition: all 0.3s ease;
    box-sizing: border-box;
  }

  .input-group input:focus {
    outline: none;
    border-color: #667eea;
    background: rgba(255, 255, 255, 0.08);
  }

  .input-group input::placeholder {
    color: rgba(255, 255, 255, 0.4);
  }

  .btn-primary, .btn-google {
    width: 100%;
    padding: 1rem;
    border: none;
    border-radius: 12px;
    font-size: 1rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.3s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
  }

  .btn-primary {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: #fff;
  }

  .btn-google {
    background: #fff;
    color: #333;
    margin-top: 1rem;
  }

  .btn-primary:hover:not(:disabled), .btn-google:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 10px 30px rgba(102, 126, 234, 0.4);
  }

  .btn-primary:disabled, .btn-google:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .spinner {
    width: 16px;
    height: 16px;
    border: 2px solid rgba(255, 255, 255, 0.3);
    border-top-color: #fff;
    border-radius: 50%;
    animation: spin 0.6s linear infinite;
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  .divider {
    text-align: center;
    margin: 1.5rem 0;
    position: relative;
  }

  .divider::before, .divider::after {
    content: '';
    position: absolute;
    top: 50%;
    width: 45%;
    height: 1px;
    background: rgba(255, 255, 255, 0.1);
  }

  .divider::before { left: 0; }
  .divider::after { right: 0; }

  .divider span {
    color: rgba(255, 255, 255, 0.5);
    background: rgba(255, 255, 255, 0.05);
    padding: 0.25rem 1rem;
    border-radius: 20px;
    font-size: 0.85rem;
  }

  .footer-text {
    text-align: center;
    margin-top: 1.5rem;
    color: rgba(255, 255, 255, 0.6);
    font-size: 0.9rem;
  }

  .link-btn {
    background: none;
    border: none;
    color: #667eea;
    font-weight: 600;
    cursor: pointer;
    text-decoration: underline;
  }

  .features-section {
    margin-top: 3rem;
    text-align: center;
    position: relative;
    z-index: 1;
  }

  .features-section h3 {
    color: #fff;
    font-size: 1.25rem;
    margin-bottom: 1.5rem;
  }

  .feature-list {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 1rem;
    max-width: 450px;
  }

  .feature-item {
    background: rgba(255, 255, 255, 0.05);
    backdrop-filter: blur(10px);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 12px;
    padding: 1rem;
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  .feature-item span {
    font-size: 1.5rem;
  }

  .feature-item p {
    margin: 0;
    color: rgba(255, 255, 255, 0.8);
    font-size: 0.85rem;
    text-align: left;
  }

  @media (max-width: 600px) {
    .auth-card {
      padding: 2rem 1.5rem;
    }
    .feature-list {
      grid-template-columns: 1fr;
    }
  }
</style>
