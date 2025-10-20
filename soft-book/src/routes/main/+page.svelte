<script>
  // ... (sab same hai jo pehle diya tha)
  onMount(() => {
    userStore.initialize();
    const unsubscribe = userStore.subscribe((user) => {
      if (!user) {
        goto('/auth', { replaceState: true });
        return;
      }
      userId = user.uid;
      subscriptionType = user.subscriptionType || 'free';
      console.log('', userId, subscriptionType);
      fetchQuotaInfo();
    });
    // ... (baki code same)
  });
  // ... (baki functions aur HTML same)
</script>