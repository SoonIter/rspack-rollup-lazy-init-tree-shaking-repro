const lazy = (initializers) => () => initializers[Object.keys(initializers)[0]]();

const initOffline = lazy({
  offline() {
    console.log('OFFLINE_PAYLOAD');
  },
});

var isOnline = 'online' === 'online';
if (isOnline) {
  console.log('online');
} else {
  initOffline();
}
