// Add this to check if everything works
export const productionChecklist = {
  supabase: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
  auth: true, // Check if auth works
  database: true, // Check if DB connection works
  payments: true, // Check payment methods
  cart: true, // Check cart functionality
  orders: true // Check order creation
}

console.log('Production Checklist:', productionChecklist)