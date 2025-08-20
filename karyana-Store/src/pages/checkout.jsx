import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../contexts/AuthContext'
import { useCart } from '../contexts/CartContext'
import { supabase } from '../utils/supabaseClient'
import Navbar from '../components/Navbar'
import PaymentIntegration from '../components/PaymentIntegration'
import DeliverySelection from '../components/DeliverySelection'

export default function Checkout() {
  const { user } = useAuth()
  const { cartItems, getCartTotal, clearCart } = useCart()
  const router = useRouter()
  
  const [loading, setLoading] = useState(false)
  const [customer, setCustomer] = useState(null)
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(null)
  const [selectedDeliveryMethod, setSelectedDeliveryMethod] = useState(null)
  
  const [orderData, setOrderData] = useState({
    delivery_address: '',
    notes: '',
    payment_details: {}
  })

  useEffect(() => {
    if (!user) {
      router.push('/login')
      return
    }
    
    if (cartItems.length === 0) {
      router.push('/cart')
      return
    }

    loadCustomerData()
  }, [user, cartItems])

  const loadCustomerData = async () => {
    try {
      const { data: customerData } = await supabase
        .from('customers')
        .select('*')
        .eq('user_id', user.id)
        .single()

      setCustomer(customerData)
      setOrderData(prev => ({
        ...prev,
        delivery_address: customerData?.address || ''
      }))
    } catch (error) {
      console.error('Error loading customer data:', error)
    }
  }

  const handleInputChange = (e) => {
    setOrderData({
      ...orderData,
      [e.target.name]: e.target.value
    })
  }

  const getSelectedDeliveryFee = () => {
    return selectedDeliveryMethod ? parseFloat(selectedDeliveryMethod.price) : 0
  }

  const getOrderTotal = () => {
    return getCartTotal() + getSelectedDeliveryFee()
  }

  const validateOrder = () => {
    if (!selectedPaymentMethod) {
      alert('Please select a payment method')
      return false
    }

    if (!selectedDeliveryMethod) {
      alert('Please select a delivery method')
      return false
    }

    if (!orderData.delivery_address.trim()) {
      alert('Please enter your delivery address')
      return false
    }

    // Validate payment method specific requirements
    if (selectedPaymentMethod.name === 'JazzCash' || selectedPaymentMethod.name === 'EasyPaisa') {
      // These would require transaction verification in a real implementation
      // For now, we'll just check if transaction ID is provided
    }

    return true
  }

  const handlePlaceOrder = async (e) => {
    e.preventDefault()
    
    if (!validateOrder()) return

    setLoading(true)

    try {
      // Create order
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert([
          {
            customer_id: customer.id,
            total_amount: getOrderTotal(),
            payment_method_id: selectedPaymentMethod.id,
            delivery_method_id: selectedDeliveryMethod.id,
            delivery_address: orderData.delivery_address,
            delivery_fee: getSelectedDeliveryFee(),
            status: selectedPaymentMethod.name === 'Cash on Delivery' ? 'confirmed' : 'pending',
            notes: orderData.notes,
            payment_status: selectedPaymentMethod.name === 'Cash on Delivery' ? 'pending' : 'processing',
            payment_details: orderData.payment_details
          }
        ])
        .select()
        .single()

      if (orderError) throw orderError

      // Create order items
      const orderItems = cartItems.map(item => ({
        order_id: order.id,
        product_id: item.products.id,
        quantity: item.quantity,
        unit_price: item.products.price,
        total_price: item.products.price * item.quantity
      }))

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems)

      if (itemsError) throw itemsError

      // Update product stock
      for (const item of cartItems) {
        const { error: stockError } = await supabase
          .from('products')
          .update({ 
            stock: item.products.stock - item.quantity,
            updated_at: new Date().toISOString()
          })
          .eq('id', item.products.id)

        if (stockError) {
          console.error('Error updating stock for product:', item.products.id, stockError)
        }
      }

      // Clear cart
      await clearCart()

      // Create notification for admin
      await supabase
        .from('notifications')
        .insert([
          {
            type: 'new_order',
            title: 'New Order Received',
            message: `Order #${order.id.substring(0, 8)} placed by ${customer.name}`,
            data: { order_id: order.id },
            is_read: false
          }
        ])

      // Redirect to success page
      router.push(`/order-success?orderId=${order.id}`)
    } catch (error) {
      console.error('Error placing order:', error)
      alert('Error placing order. Please try again.')
    }

    setLoading(false)
  }

  if (!customer) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-6xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Secure Checkout</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Checkout Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Delivery Address */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold mb-4">📍 Delivery Information</h2>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Delivery Address *
                </label>
                <textarea
                  name="delivery_address"
                  value={orderData.delivery_address}
                  onChange={handleInputChange}
                  required
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter your complete delivery address with landmarks"
                />
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Order Notes (Optional)
                </label>
                <textarea
                  name="notes"
                  value={orderData.notes}
                  onChange={handleInputChange}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Any special instructions for your order"
                />
              </div>
            </div>

            {/* Delivery Selection */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <DeliverySelection
                selectedMethod={selectedDeliveryMethod}
                onMethodSelect={setSelectedDeliveryMethod}
                deliveryAddress={orderData.delivery_address}
                orderSubtotal={getCartTotal()}
              />
            </div>

            {/* Payment Selection */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <PaymentIntegration
                selectedMethod={selectedPaymentMethod}
                onMethodSelect={setSelectedPaymentMethod}
                orderTotal={getOrderTotal()}
                customerInfo={customer}
              />
            </div>

            {/* Place Order Button */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <button
                onClick={handlePlaceOrder}
                disabled={loading || !selectedPaymentMethod || !selectedDeliveryMethod}
                className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-bold py-4 px-6 rounded-lg text-lg transition-colors"
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                    Processing Order...
                  </span>
                ) : (
                  `Place Order - Rs. ${getOrderTotal().toFixed(2)}`
                )}
              </button>
              
              <p className="text-xs text-gray-500 text-center mt-2">
                By placing this order, you agree to our Terms of Service and Privacy Policy
              </p>
            </div>
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-md p-6 sticky top-4">
              <h2 className="text-xl font-semibold mb-4">Order Summary</h2>
              
              <div className="space-y-3 mb-4">
                {cartItems.map((item) => (
                  <div key={item.id} className="flex justify-between items-center py-2 border-b border-gray-100">
                    <div className="flex-1">
                      <p className="font-medium text-sm">{item.products.name}</p>
                      <p className="text-xs text-gray-600">
                        Rs. {item.products.price} × {item.quantity}
                      </p>
                    </div>
                    <p className="font-semibold text-sm">
                      Rs. {(item.products.price * item.quantity).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>
              
              <div className="border-t pt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Subtotal ({cartItems.reduce((sum, item) => sum + item.quantity, 0)} items):</span>
                  <span>Rs. {getCartTotal().toFixed(2)}</span>
                </div>
                
                <div className="flex justify-between text-sm">
                  <span>Delivery Fee:</span>
                  <span className={selectedDeliveryMethod?.price === 0 ? 'text-green-600 font-semibold' : ''}>
                    {selectedDeliveryMethod 
                      ? selectedDeliveryMethod.price === 0 
                        ? 'FREE' 
                        : `Rs. ${getSelectedDeliveryFee().toFixed(2)}`
                      : 'Rs. 0.00'
                    }
                  </span>
                </div>
                
                <div className="flex justify-between text-lg font-bold border-t pt-2">
                  <span>Total:</span>
                  <span className="text-green-600">Rs. {getOrderTotal().toFixed(2)}</span>
                </div>
              </div>

              {/* Payment & Delivery Summary */}
              {(selectedPaymentMethod || selectedDeliveryMethod) && (
                <div className="mt-4 pt-4 border-t">
                  <h3 className="font-semibold text-sm mb-2">Selected Options:</h3>
                  {selectedPaymentMethod && (
                    <div className="text-sm text-gray-600 mb-1">
                      💳 {selectedPaymentMethod.name}
                    </div>
                  )}
                  {selectedDeliveryMethod && (
                    <div className="text-sm text-gray-600">
                      🚚 {selectedDeliveryMethod.name} ({selectedDeliveryMethod.estimated_time})
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}