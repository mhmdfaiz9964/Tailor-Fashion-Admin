import { collection, getDocs, writeBatch } from "firebase/firestore";
import { db } from "../firebase";

const BUSINESS_COLLECTIONS = [
  "customers",
  "suppliers",
  "products",
  "categories",
  "units",
  "invoices",
  "sales",
  "purchases",
  "payments",
  "cheques",
  "returns",
  "expenses",
  "banks",
  "transactions",
  "stock_adjustments",
  "quotations",
  "reminders",
  "notifications",
  "notebook",
  "quick_notes"
];

/**
 * Safely resets all business data by batch deleting all documents 
 * in the predefined business collections.
 * Uses chunks of 500 to adhere to Firestore batch limits.
 */
export const resetDemoData = async (): Promise<void> => {
  for (const colName of BUSINESS_COLLECTIONS) {
    const colRef = collection(db, colName);
    const snapshot = await getDocs(colRef);
    
    if (snapshot.empty) continue;

    // Firestore allows max 500 operations per batch
    const BATCH_SIZE = 500;
    for (let i = 0; i < snapshot.docs.length; i += BATCH_SIZE) {
      const chunk = snapshot.docs.slice(i, i + BATCH_SIZE);
      const batch = writeBatch(db);
      
      for (const d of chunk) {
        batch.delete(d.ref);
      }
      
      await batch.commit();
    }
  }
};
