import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import api from '../config/api';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_placeholder');

const PaymentForm = ({ bookingDetails, totalAmount }) => {
  const stripe = useStripe();
  const elements = useElements();
  const navigate = useNavigate();
  const [processing, setProcessing] = useState(false);
  const [clientSecret, setClientSecret] = useState('');

  useEffect(() => {
    // Create payment intent
    const createPaymentIntent = async () => {
      try {
        const response = await api.post('/api/payments/create-intent', {
          amount: totalAmount
        });
        setClientSecret(response.data.clientSecret);
      } catch (error) {
        toast.error('Failed to initialize payment');
        console.error('Error:', error);
      }
    };

    createPaymentIntent();
  }, [totalAmount]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setProcessing(true);

    try {
      const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: elements.getElement(CardElement),
        }
      });

      if (error) {
        toast.error(error.message);
        setProcessing(false);
        return;
      }

      if (paymentIntent.status === 'succeeded') {
        // Create booking
        const bookingResponse = await api.post('/api/bookings', {
          movieId: bookingDetails.movieId,
          theaterId: bookingDetails.theaterId,
          showtime: bookingDetails.showtime,
          showDate: bookingDetails.showDate,
          seats: bookingDetails.seats,
          amount: totalAmount,
          foodBeverage: bookingDetails.foodBeverage,
          paymentId: paymentIntent.id
        });

        if (bookingResponse.data.success) {
          toast.success('Payment successful!');
          navigate(`/booking-success/${bookingResponse.data.booking._id}`);
        }
      }
    } catch (error) {
      toast.error('Payment failed');
      console.error('Error:', error);
    } finally {
      setProcessing(false);
    }
  };

  const cardElementOptions = {
    style: {
      base: {
        fontSize: '16px',
        color: '#424770',
        '::placeholder': {
          color: '#aab7c4',
        },
      },
      invalid: {
        color: '#9e2146',
      },
    },
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="p-4 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800">
        <CardElement options={cardElementOptions} />
      </div>
      <button
        type="submit"
        disabled={!stripe || processing || !clientSecret}
        className="btn-primary w-full py-3 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {processing ? 'Processing...' : `Pay ₹${totalAmount}`}
      </button>
    </form>
  );
};

const Payment = () => {
  const navigate = useNavigate();
  const [bookingDetails, setBookingDetails] = useState(null);

  useEffect(() => {
    const details = JSON.parse(sessionStorage.getItem('bookingDetails'));
    if (!details || !details.seats || details.seats.length === 0) {
      toast.error('Please select seats first');
      navigate('/movies');
      return;
    }
    setBookingDetails(details);
  }, [navigate]);

  if (!bookingDetails) return null;

  const calculateTotal = () => {
    const seatsTotal = bookingDetails.seats.reduce((sum, seat) => sum + seat.price, 0);
    const foodTotal = (bookingDetails.foodBeverage?.popcorn || 0) * 100 + 
                     (bookingDetails.foodBeverage?.drinks || 0) * 50;
    return seatsTotal + foodTotal;
  };

  const totalAmount = calculateTotal();

  return (
    <div className="min-h-screen max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Payment</h1>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Order Summary */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="card"
        >
          <h2 className="text-2xl font-bold mb-4">Order Summary</h2>
          
          <div className="mb-4">
            <img
              src={bookingDetails.movie.posterUrl}
              alt={bookingDetails.movie.title}
              className="w-32 h-48 object-cover rounded-lg mb-4"
            />
            <h3 className="font-bold text-lg">{bookingDetails.movie.title}</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {bookingDetails.theaterName}
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {bookingDetails.showtime}
            </p>
          </div>

          <div className="mb-4">
            <h4 className="font-semibold mb-2">Seats</h4>
            <div className="space-y-1">
              {bookingDetails.seats.map((seat, idx) => (
                <div key={idx} className="flex justify-between text-sm">
                  <span>{seat.row}{seat.seat} {seat.isPremium && '(Premium)'}</span>
                  <span>₹{seat.price}</span>
                </div>
              ))}
            </div>
          </div>

          {(bookingDetails.foodBeverage?.popcorn > 0 || bookingDetails.foodBeverage?.drinks > 0) && (
            <div className="mb-4">
              <h4 className="font-semibold mb-2">Food & Beverage</h4>
              {bookingDetails.foodBeverage.popcorn > 0 && (
                <div className="flex justify-between text-sm">
                  <span>Popcorn x{bookingDetails.foodBeverage.popcorn}</span>
                  <span>₹{bookingDetails.foodBeverage.popcorn * 100}</span>
                </div>
              )}
              {bookingDetails.foodBeverage.drinks > 0 && (
                <div className="flex justify-between text-sm">
                  <span>Drinks x{bookingDetails.foodBeverage.drinks}</span>
                  <span>₹{bookingDetails.foodBeverage.drinks * 50}</span>
                </div>
              )}
            </div>
          )}

          <div className="border-t pt-4">
            <div className="flex justify-between font-bold text-xl">
              <span>Total</span>
              <span>₹{totalAmount}</span>
            </div>
          </div>
        </motion.div>

        {/* Payment Form */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="card"
        >
          <h2 className="text-2xl font-bold mb-4">Payment Details</h2>
          
          <Elements stripe={stripePromise}>
            <PaymentForm bookingDetails={bookingDetails} totalAmount={totalAmount} />
          </Elements>

          <p className="mt-4 text-xs text-gray-500 dark:text-gray-400 text-center">
            Test card: 4242 4242 4242 4242 | Any future date | Any CVC
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default Payment;

