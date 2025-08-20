import { useState, useEffect } from 'react'
import { supabase } from '../utils/supabaseClient'

export default function DeliverySelection({ 
  selectedMethod, 
  onMethodSelect,
  deliveryAddress,
  orderSubtotal 
}) {
  const [deliveryMethods, setDeliveryMethods] = useState([])
  const [loading, setLoading] = useState(true)
  const [deliveryNotes, setDeliveryNotes] = useState('')

  useEffect(() => {
    loadDeliveryMethods()
  }, [])

  const loadDeliveryMethods = async () => {
    try {
      const { data, error } = await supabase
        .from('delivery_methods')
        .select('*')
        .eq('is_active', true)
        .order('price')

      if (error) throw error
      
      // Process delivery methods based on order subtotal
      const processedMethods = data.map(method => {
        if (method.name === 'Free Delivery' && orderSubtotal < 1000) {
          return {
            ...method,
            is_available: false,
            unavailable_reason: 'Minimum order Rs. 1000 required'
          }
        }
        return {
          ...method,
          is_available: true
        }
      })

      setDeliveryMethods(processedMethods || [])
    } catch (error) {
      console.error('Error loading delivery methods:', error)
    }
    setLoading(false)
  }

  const handleDeliveryMethodChange = (methodId) => {
    const method = deliveryMethods.find(m => m.id === methodId)
    onMethodSelect(method)
  }

  const getDeliveryIcon = (methodName) => {
    const icons = {
      'Standard Delivery': '🚚',
      'Express Delivery': '⚡',
      'Bykea Delivery': '🏍️',
      'Uber Delivery': '🚗',
      'Free Delivery': '🆓'
    }
    return icons[methodName] || '📦'
  }

  const getDeliveryFee = (method) => {
    if (!method.is_available) return 'Not Available'
    if (method.price === 0) return 'FREE'
    return `Rs. ${method.price}`
  }

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-4 bg-gray-200 rounded w-1/4"></div>
        <div className="space-y-2">
          <div className="h-20 bg-gray-200 rounded"></div>
          <div className="h-20 bg-gray-200 rounded"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900">Select Delivery Method</h3>
      
      <div className="bg-gray-50 p-3 rounded-lg">
        <p className="text-sm text-gray-600">
          <strong>Delivery Address:</strong> {deliveryAddress}
        </p>
      </div>

      <div className="space-y-3">
        {deliveryMethods.map((method) => (
          <label
            key={method.id}
            className={`flex items-center p-4 border rounded-lg cursor-pointer transition-colors ${
              !method.is_available
                ? 'border-gray-200 bg-gray-50 cursor-not-allowed opacity-60'
                : selectedMethod?.id === method.id
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <input
              type="radio"
              name="deliveryMethod"
              value={method.id}
              checked={selectedMethod?.id === method.id}
              onChange={() => method.is_available && handleDeliveryMethodChange(method.id)}
              disabled={!method.is_available}
              className="sr-only"
            />
            <div className="flex items-center flex-1">
              <span className="text-2xl mr-3">{getDeliveryIcon(method.name)}</span>
              <div className="flex-1">
                <div className="flex justify-between items-center">
                  <div className="font-medium text-gray-900">{method.name}</div>
                  <div className={`font-bold ${
                    method.price === 0 ? 'text-green-600' : 'text-gray-900'
                  }`}>
                    {getDeliveryFee(method)}
                  </div>
                </div>
                <div className="text-sm text-gray-600">{method.description}</div>
                <div className="text-sm text-blue-600">
                  🕒 Estimated Time: {method.estimated_time}
                </div>
                {!method.is_available && (
                  <div className="text-sm text-red-600 mt-1">
                    ⚠️ {method.unavailable_reason}
                  </div>
                )}
              </div>
            </div>
            {selectedMethod?.id === method.id && method.is_available && (
              <span className="text-blue-500">✓</span>
            )}
          </label>
        ))}
      </div>

      {selectedMethod && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="font-semibold text-blue-800 mb-2">Delivery Information</h4>
          <div className="text-sm text-blue-700 space-y-1">
            <div><strong>Method:</strong> {selectedMethod.name}</div>
            <div><strong>Estimated Time:</strong> {selectedMethod.estimated_time}</div>
            <div><strong>Delivery Fee:</strong> {getDeliveryFee(selectedMethod)}</div>
          </div>
          
          <div className="mt-3">
            <label className="block text-sm font-medium text-blue-800 mb-1">
              Special Delivery Instructions (Optional)
            </label>
            <textarea
              value={deliveryNotes}
              onChange={(e) => setDeliveryNotes(e.target.value)}
              placeholder="Any special instructions for the delivery person..."
              rows={2}
              className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            />
          </div>
        </div>
      )}
    </div>
  )
}