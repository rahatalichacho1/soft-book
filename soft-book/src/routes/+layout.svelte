<script>
  import { onMount } from 'svelte';
  import { userStore } from '$lib/stores/auth';
  import { goto } from '$app/navigation';

  onMount(() => {
    // Initialization is now handled in +layout.js

    // This subscription handles redirects and is still necessary.
    const unsubscribe = userStore.subscribe(user => {
      // Check if the code is running in the browser before using window.location
      if (typeof window !== 'undefined') {
        if (user && window.location.pathname === '/auth') {
          goto('/'); // Redirect to home if user is logged in and on auth page
        } else if (!user && window.location.pathname !== '/auth') {
          goto('/auth'); // Redirect to auth if no user and not on auth page
        }
      }
    });

    return () => unsubscribe(); // Cleanup the subscription on component destroy
  });
</script>

<slot />

<style>
  :global(body) {
    margin: 0;
    padding: 0;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  }

  /* Your loading screen styles */
  .loading-screen {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    background: #0a0e1a;
    color: #fff;
  }

  .spinner {
    width: 50px;
    height: 50px;
    border: 4px solid rgba(255, 255, 255, 0.1);
    border-top-color: #667eea;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
    margin-bottom: 1rem;
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  .loading-screen p {
    font-size: 1.1rem;
    color: rgba(255, 255, 255, 0.7);
  }
</style>