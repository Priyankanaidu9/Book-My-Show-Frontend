import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../config/api';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';

const MyBookings = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchBookings();
    }
  }, [user]);

  const fetchBookings = async () => {
    try {
      const response = await api.get(`/api/bookings/${user.id}`);
      setBookings(response.data);
    } catch (error) {
      toast.error('Failed to fetch bookings');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-4xl font-bold mb-8">My Bookings</h1>

      {bookings.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-xl text-gray-600 dark:text-gray-400 mb-4">
            You haven't made any bookings yet
          </p>
          <Link to="/movies" className="btn-primary">
            Browse Movies
          </Link>
        </div>
      ) : (
        <div className="grid gap-6">
          {bookings.map((booking) => (
            <motion.div
              key={booking._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="card"
            >
              <div className="grid md:grid-cols-4 gap-6">
                <img
                  src={booking.movieId.posterUrl}
                  alt={booking.movieId.title}
                  className="w-full h-48 object-cover rounded-lg"
                />
                <div className="md:col-span-3">
                  <h2 className="text-2xl font-bold mb-2">{booking.movieId.title}</h2>
                  <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400 mb-4">
                    <p>
                      <strong>Theater:</strong> {booking.theaterId.name}
                    </p>
                    <p>
                      <strong>Date:</strong> {new Date(booking.showDate).toLocaleDateString()}
                    </p>
                    <p>
                      <strong>Time:</strong> {booking.showtime}
                    </p>
                    <p>
                      <strong>Seats:</strong>{' '}
                      {booking.seats.map((s, idx) => (
                        <span key={idx}>
                          {s.row}{s.seat}
                          {idx < booking.seats.length - 1 && ', '}
                        </span>
                      ))}
                    </p>
                    <p>
                      <strong>Amount:</strong> ₹{booking.amount}
                    </p>
                    <p>
                      <strong>Status:</strong>{' '}
                      <span className={`px-2 py-1 rounded ${
                        booking.status === 'confirmed'
                          ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200'
                          : 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'
                      }`}>
                        {booking.status}
                      </span>
                    </p>
                  </div>
                  <Link
                    to={`/booking-success/${booking._id}`}
                    className="btn-primary inline-block"
                  >
                    View Ticket
                  </Link>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyBookings;

