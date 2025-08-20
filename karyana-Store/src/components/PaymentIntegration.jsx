import { useState, useEffect } from 'react'
import { supabase } from '../utils/supabaseClient'

export default function PaymentIntegration({ 
  selectedMethod, 
  onMethodSelect, 
  orderTotal,
  customerInfo 
}) {
  const [paymentMethods, setPaymentMethods] = useState([])
  const [loading, setLoading] = useState(true)
  const [paymentDetails, setPaymentDetails] = useState({
    jazzCashNumber: '',
    easyPaisaNumber: '',
    bankAccountNumber: '',
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    transactionId: ''
  })

  useEffect(() => {
    loadPaymentMethods()
  }, [])

  const loadPaymentMethods = async () => {
    try {
      const { data, error } = await supabase
        .from('payment_methods')
        .select('*')
        .eq('is_active', true)
        .order('name')

      if (error) throw error
      setPaymentMethods(data || [])
    } catch (error) {
      console.error('Error loading payment methods:', error)
    }
    setLoading(false)
  }

  const handlePaymentMethodChange = (methodId) => {
    const method = paymentMethods.find(m => m.id === methodId)
    onMethodSelect(method)
  }

  const handlePaymentDetailChange = (field, value) => {
    setPaymentDetails(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const getPaymentIcon = (methodName) => {
    const icons = {
      'Cash on Delivery': '💵',
      'JazzCash': '📱',
      'EasyPaisa': '💳',
      'Bank Transfer': '🏦',
      'Credit/Debit Card': '💳'
    }
    return icons[methodName] || '💰'
  }

  const renderPaymentForm = () => {
    if (!selectedMethod) return null

    switch (selectedMethod.name) {
      case 'Cash on Delivery':
        return (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mt-4">
            <div className="flex items-center">
              <span className="text-2xl mr-3">💵</span>
              <div>
                <h4 className="font-semibold text-green-800">Cash on Delivery Selected</h4>
                <p className="text-sm text-green-600">
                  You will pay Rs. {orderTotal} when your order is delivered.
                  Please keep exact change ready.
                </p>
              </div>
            </div>
          </div>
        )

      case 'JazzCash':
        return (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
            <h4 className="font-semibold text-blue-800 mb-3">📱 JazzCash Payment</h4>
            <div className="space-y-3">
              <div className="bg-blue-100 p-3 rounded">
                <p className="text-sm text-blue-800">
                  <strong>Instructions:</strong>
                </p>
                <ol className="text-sm text-blue-700 mt-2 space-y-1">
                  <li>1. Dial *786# from your Jazz number</li>
                  <li>2. Select "Send Money"</li>
                  <li>3. Send Rs. {orderTotal} to: <strong>03001234567</strong></li>
                  <li>4. Enter the transaction ID below</li>
                </ol>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Your JazzCash Number
                </label>
                <input
                  type="tel"
                  placeholder="03001234567"
                  value={paymentDetails.jazzCashNumber}
                  onChange={(e) => handlePaymentDetailChange('jazzCashNumber', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Transaction ID
                </label>
                <input
                  type="text"
                  placeholder="Enter transaction ID after payment"
                  value={paymentDetails.transactionId}
                  onChange={(e) => handlePaymentDetailChange('transactionId', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>
          </div>
        )

      case 'EasyPaisa':
        return (
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 mt-4">
            <h4 className="font-semibold text-purple-800 mb-3">💳 EasyPaisa Payment</h4>
            <div className="space-y-3">
              <div className="bg-purple-100 p-3 rounded">
                <p className="text-sm text-purple-800">
                  <strong>Instructions:</strong>
                </p>
                <ol className="text-sm text-purple-700 mt-2 space-y-1">
                  <li>1. Open EasyPaisa app or dial *786#</li>
                  <li>2. Select "Send Money"</li>
                  <li>3. Send Rs. {orderTotal} to: <strong>03009876543</strong></li>
                  <li>4. Enter the transaction ID below</li>
                </ol>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Your EasyPaisa Number
                </label>
                <input
                  type="tel"
                  placeholder="03001234567"
                  value={paymentDetails.easyPaisaNumber}
                  onChange={(e) => handlePaymentDetailChange('easyPaisaNumber', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Transaction ID
                </label>
                <input
                  type="text"
                  placeholder="Enter transaction ID after payment"
                  value={paymentDetails.transactionId}
                  onChange={(e) => handlePaymentDetailChange('transactionId', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>
            </div>
          </div>
        )

      case 'Bank Transfer':
        return (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mt-4">
            <h4 className="font-semibold text-gray-800 mb-3">🏦 Bank Transfer Payment</h4>
            <div className="space-y-3">
              <div className="bg-gray-100 p-3 rounded">
                <p className="text-sm text-gray-800">
                  <strong>Bank Details:</strong>
                </p>
                <div className="text-sm text-gray-700 mt-2">
                  <div><strong>Bank:</strong> Allied Bank Limited</div>
                  <div><strong>Account Title:</strong> Karyana Store</div>
                  <div><strong>Account Number:</strong> 1234-5678-9012-3456</div>
                  <div><strong>Amount:</strong> Rs. {orderTotal}</div>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Your Account Number (for verification)
                </label>
                <input
                  type="text"
                  placeholder="Enter your bank account number"
                  value={paymentDetails.bankAccountNumber}
                  onChange={(e) => handlePaymentDetailChange('bankAccountNumber', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Transaction Reference
                </label>
                <input
                  type="text"
                  placeholder="Enter transaction reference"
                  value={paymentDetails.transactionId}
                  onChange={(e) => handlePaymentDetailChange('transactionId', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500"
                  required
                />
              </div>
            </div>
          </div>
        )

      default:
        return null
    }
  }

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-4 bg-gray-200 rounded w-1/4"></div>
        <div className="space-y-2">
          <div className="h-16 bg-gray-200 rounded"></div>
          <div className="h-16 bg-gray-200 rounded"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900">Select Payment Method</h3>
      
      <div className="space-y-3">
        {paymentMethods.map((method) => (
          <label
            key={method.id}
            className={`flex items-center p-4 border rounded-lg cursor-pointer transition-colors ${
              selectedMethod?.id === method.id
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <input
              type="radio"
              name="paymentMethod"
              value={method.id}
              checked={selectedMethod?.id === method.id}
              onChange={() => handlePaymentMethodChange(method.id)}
              className="sr-only"
            />
            <div className="flex items-center flex-1">
              <span className="text-2xl mr-3">{getPaymentIcon(method.name)}</span>
              <div>
                <div className="font-medium text-gray-900">{method.name}</div>
                <div className="text-sm text-gray-600">{method.description}</div>
              </div>
            </div>
            {selectedMethod?.id === method.id && (
              <span className="text-blue-500">✓</span>
            )}
          </label>
        ))}
      </div>

      {renderPaymentForm()}
    </div>
  )
}