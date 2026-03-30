const admin = require("firebase-admin");
const express = require("express");

const serviceAccount = require("./serviceAccount.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

const app = express();
app.get("/", (req, res) => {
  res.send("FCM Server Running");
});

console.log("Notification server running...");

// Listen all chat messages
db.collectionGroup("messages").onSnapshot((snapshot) => {
  snapshot.docChanges().forEach(async (change) => {
    if (change.type === "added") {
      const data = change.doc.data();

      const senderId = data.sender;
      const text = data.text;

      const chatId = change.doc.ref.parent.parent.id;

      const chatDoc = await db.collection("chats").doc(chatId).get();
      const chatData = chatDoc.data();

      let receiverId;
      if (chatData.users[0] === senderId) {
        receiverId = chatData.users[1];
      } else {
        receiverId = chatData.users[0];
      }

      const userDoc = await db.collection("users").doc(receiverId).get();
      const token = userDoc.data().fcmToken;

      const senderDoc = await db.collection("users").doc(senderId).get();
      const senderName = senderDoc.data().username;

      if (!token) return;

      const message = {
        token: token,
        notification: {
          title: senderName,
          body: text,
        },
        data: {
          chatId: chatId,
          otherId: senderId,
        },
      };

      await admin.messaging().send(message);
      console.log("Notification sent");
    }
  });
});

app.listen(3000, () => console.log("Server running on port 3000"));