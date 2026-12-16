importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyBvyBYEnmwlRpRGOMIzZZYGdbF2wmJqERM',
  authDomain: 'chaudhary-parivar.firebaseapp.com',
  projectId: 'chaudhary-parivar',
  storageBucket: 'chaudhary-parivar.firebasestorage.app',
  messagingSenderId: '254058751458',
  appId: '1:254058751458:web:5fb112da765c811d0605bb',
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  // When payload.notification is present, Firebase SDK automatically renders the notification
  if (payload?.notification) return;
  const { title, body, imageUrl } = payload?.data || {};
  if (!title && !body) return;
  self.registration.showNotification(title || 'Parivar', {
    body: body || '',
    icon: '/favicon.ico',
    image: imageUrl || '',
    badge: '/favicon.ico',
  });
});
