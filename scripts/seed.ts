const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');

// Initialize Firebase Admin
// Make sure to download your service account key and place it at scripts/serviceAccountKey.json
// const serviceAccount = require('./serviceAccountKey.json');

/*
initializeApp({
  credential: cert(serviceAccount)
});
*/

// const db = getFirestore();
// const auth = getAuth();

async function seed() {
  console.log("Seeding database...");
  console.log("Uncomment the initialization code and provide a serviceAccountKey.json to run this script.");
  
  /*
  try {
    // 1. Create Demo User Auth
    const demoEmail = "demo@tailorfashion.com";
    const demoPassword = "password123";
    let userRecord;
    
    try {
      userRecord = await auth.getUserByEmail(demoEmail);
      console.log("Demo user auth already exists.");
    } catch (e) {
      userRecord = await auth.createUser({
        email: demoEmail,
        password: demoPassword,
        displayName: "Admin User",
      });
      console.log("Demo user auth created:", userRecord.uid);
    }

    // 2. Create User Document
    await db.collection("users").doc(userRecord.uid).set({
      uid: userRecord.uid,
      fullName: "Admin User",
      email: demoEmail,
      mobile: "0000000000",
      role: "Super Admin",
      status: "Active",
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    }, { merge: true });
    console.log("User document seeded.");

    // 3. Create Company Profile
    await db.collection("settings").doc("company_profile").set({
      name: "TAILOR FASHION",
      slug: "Trimming Store",
      mobile: "+123456789",
      email: "info@tailorfashion.com",
      address: "123 Fashion Street, City, Country",
      logo: "",
      headerImage: "",
      invoicePrefix: "INV",
      currency: "Rs.",
      updatedAt: Timestamp.now()
    }, { merge: true });
    console.log("Company profile seeded.");

    console.log("Database seeded successfully!");
  } catch (error) {
    console.error("Error seeding database:", error);
  }
  */
}

seed();
