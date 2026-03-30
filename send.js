const admin = require("firebase-admin");
const express = require("express");

const app = express();

// Render environment variable
const PORT = process.env.PORT || 10000;

// Service account from environment variable
const serviceAccount = JSON.parse(process.env.SERVICE_ACCOUNT);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

app.get("/", (req, res) => {
  res.send("FCM Server Running");
});

app.listen(PORT, () => {
  console.log("Server running on port " + PORT);
});

// Listen notifications collection
db.collection("notifications").onSnapshot(snapshot => {
  snapshot.docChanges().forEach(async change => {
    if (change.type === "added") {
      const data = change.doc.data();

      const message = {
        token: data.token,
        notification: {
          title: data.title,
          body: data.body,
        },
        data: {
          chatId: data.chatId,
          otherId: data.otherId,
        },
      };

      await admin.messaging().send(message);
      await change.doc.ref.delete();
    }
  });
});
