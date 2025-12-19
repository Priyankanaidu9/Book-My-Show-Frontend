import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import api from '../config/api';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';

const SeatSelection = () => {
  const navigate = useNavigate();
  const [bookingDetails, setBookingDetails] = useState(null);
  const [seats, setSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes in seconds
  const [foodBeverage, setFoodBeverage] = useState({ popcorn: 0, drinks: 0 });
  const socketRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    // Get booking details from sessionStorage
    const details = JSON.parse(sessionStorage.getItem('bookingDetails'));
    if (!details) {
      toast.error('Please select a movie and showtime first');
      navigate('/movies');
      return;
    }
    setBookingDetails(details);

    // Immediately generate a default 10x12 layout so seats always show,
    // even if the backend /api/seats endpoint has issues.
    setSeats(generateFallbackLayout());

    // Initialize Socket.io
    const getSocketUrl = () => {
      const socketUrl = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL || 'http://localhost:5000';
      // Ensure URL has protocol
      if (socketUrl && !socketUrl.startsWith('http://') && !socketUrl.startsWith('https://')) {
        return `https://${socketUrl}`;
      }
      return socketUrl;
    };
    
    socketRef.current = io(getSocketUrl(), {
      withCredentials: true,
      transports: ['websocket', 'polling']
    });

    socketRef.current.emit('join-theater', {
      theaterId: details.theaterId,
      showtime: details.showtime
    });

    socketRef.current.on('seat-update', (updatedSeats) => {
      setSeats(updatedSeats);
    });

    socketRef.current.on('seat-locked', ({ row, seat }) => {
      setSeats(prev => prev.map(r => {
        if (r.row === row) {
          return {
            ...r,
            seats: r.seats.map(s => s.seat === seat ? { ...s, status: 'locked' } : s)
          };
        }
        return r;
      }));
    });

    socketRef.current.on('seat-unlocked', ({ row, seat }) => {
      setSeats(prev => prev.map(r => {
        if (r.row === row) {
          return {
            ...r,
            seats: r.seats.map(s => s.seat === seat ? { ...s, status: 'available' } : s)
          };
        }
        return r;
      }));
    });

    socketRef.current.on('seats-booked', (bookedSeats) => {
      setSeats(prev => prev.map(r => ({
        ...r,
        seats: r.seats.map(s => {
          const isBooked = bookedSeats.some(bs => bs.row === r.row && bs.seat === s.seat);
          return isBooked ? { ...s, status: 'booked' } : s;
        })
      })));
    });

    // Try to fetch real seats from backend (will overwrite default layout if successful)
    fetchSeats(details.theaterId, details.showtime);

    // Start 5-minute timer
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleTimeout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [navigate]);

  const generateFallbackLayout = () => {
    // 10 rows (A-J), 12 seats each (1-12)
    const rows = 'ABCDEFGHIJ'.split('');
    return rows.map((row, rowIndex) => ({
      row,
      seats: Array.from({ length: 12 }, (_, idx) => {
        const seatNum = idx + 1;
        const isPremium = rowIndex < 2 || rowIndex >= 8; // first 2 and last 2 rows premium
        return {
          seat: seatNum,
          status: 'available',
          price: isPremium ? 180 : 150,
          isPremium
        };
      })
    }));
  };

  const fetchSeats = async (theaterId, showtime) => {
    try {
      const response = await api.get(`/api/seats?theaterId=${theaterId}&showtime=${showtime}`);
      if (response.data && response.data.length > 0) {
        setSeats(response.data);
      } else {
        toast.error('No seats found for this theater, using default layout.');
        setSeats(generateFallbackLayout());
        console.error('Empty seats response:', response.data);
      }
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Failed to fetch seats';
      toast.error('Failed to fetch seats: ' + message);
      console.error('Error fetching seats:', error);
      console.error('TheaterId:', theaterId, 'Showtime:', showtime);
      setSeats(generateFallbackLayout());
    }
  };

  const handleTimeout = async () => {
    if (selectedSeats.length > 0 && bookingDetails) {
      try {
        await api.post('/api/seats/unlock', {
          theaterId: bookingDetails.theaterId,
          showtime: bookingDetails.showtime
        });
      } catch (error) {
        console.error('Error unlocking seats:', error);
      }
    }
    toast.error('Time expired! Please select seats again.');
    setSelectedSeats([]);
    setTimeLeft(300);
  };

  const handleSeatClick = async (row, seat) => {
    if (!bookingDetails) return;

    const seatData = seats.find(r => r.row === row)?.seats.find(s => s.seat === seat);
    if (!seatData || seatData.status === 'booked') {
      toast.error('This seat is already booked');
      return;
    }

    if (seatData.status === 'locked') {
      toast.error('This seat is currently locked by another user');
      return;
    }

    const isSelected = selectedSeats.some(s => s.row === row && s.seat === seat);

    if (isSelected) {
      // Deselect
      const newSelected = selectedSeats.filter(s => !(s.row === row && s.seat === seat));
      setSelectedSeats(newSelected);
      
      if (socketRef.current) {
        socketRef.current.emit('seat-deselected', {
          theaterId: bookingDetails.theaterId,
          showtime: bookingDetails.showtime,
          seat: { row, seat }
        });
      }
    } else {
      // Select (max 10 seats)
      if (selectedSeats.length >= 10) {
        toast.error('Maximum 10 seats can be selected');
        return;
      }

      const newSelected = [...selectedSeats, { row, seat, price: seatData.price, isPremium: seatData.isPremium }];
      setSelectedSeats(newSelected);

      // Lock seats
      try {
        await api.post('/api/seats/lock', {
          seats: newSelected,
          theaterId: bookingDetails.theaterId,
          showtime: bookingDetails.showtime
        });

        if (socketRef.current) {
          socketRef.current.emit('seat-selected', {
            theaterId: bookingDetails.theaterId,
            showtime: bookingDetails.showtime,
            seat: { row, seat }
          });
        }
      } catch (error) {
        toast.error(error.response?.data?.message || 'Failed to lock seat');
        setSelectedSeats(selectedSeats.filter(s => !(s.row === row && s.seat === seat)));
      }
    }
  };

  const getSeatColor = (seat, row) => {
    const isSelected = selectedSeats.some(s => s.row === row && s.seat === seat.seat);
    
    if (isSelected) return 'bg-blue-600 hover:bg-blue-700';
    if (seat.status === 'booked') return 'bg-red-500 cursor-not-allowed';
    if (seat.status === 'locked') return 'bg-yellow-500 cursor-not-allowed';
    if (seat.isPremium) return 'bg-yellow-400 hover:bg-yellow-500';
    return 'bg-green-500 hover:bg-green-600';
  };

  const calculateTotal = () => {
    const seatsTotal = selectedSeats.reduce((sum, seat) => sum + seat.price, 0);
    const foodTotal = foodBeverage.popcorn * 100 + foodBeverage.drinks * 50;
    return seatsTotal + foodTotal;
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleProceed = () => {
    if (selectedSeats.length === 0) {
      toast.error('Please select at least one seat');
      return;
    }

    // Update booking details with selected seats and F&B
    const updatedDetails = {
      ...bookingDetails,
      seats: selectedSeats,
      foodBeverage,
      totalAmount: calculateTotal()
    };
    sessionStorage.setItem('bookingDetails', JSON.stringify(updatedDetails));
    navigate('/payment');
  };

  if (!bookingDetails) return null;

  return (
    <div className="min-h-screen max-w-7xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">{bookingDetails.movie.title}</h1>
        <p className="text-gray-600 dark:text-gray-400">
          {bookingDetails.theaterName} • {bookingDetails.showtime}
        </p>
      </div>

      {/* Timer */}
      <div className="mb-6 p-4 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg">
        <p className="text-center font-semibold">
          Time remaining: <span className="text-red-600 dark:text-red-400">{formatTime(timeLeft)}</span>
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Seat Map */}
        <div className="lg:col-span-2">
          <div className="card">
            <div className="mb-4 text-center">
              <div className="inline-block w-4 h-4 bg-gray-300 rounded mr-2"></div>
              <span className="text-sm mr-4">Screen</span>
            </div>

            {/* Seat Legend */}
            <div className="flex justify-center gap-4 mb-6 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-green-500 rounded"></div>
                <span>Available</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-yellow-400 rounded"></div>
                <span>Premium</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-blue-600 rounded"></div>
                <span>Selected</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-red-500 rounded"></div>
                <span>Booked</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-yellow-500 rounded"></div>
                <span>Locked</span>
              </div>
            </div>

            {/* Seat Grid */}
            {seats.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-600 dark:text-gray-400 mb-4">Loading seats...</p>
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              </div>
            ) : (
              <div className="space-y-2">
                {seats.map((row) => (
                <div key={row.row} className="flex items-center gap-2">
                  <span className="w-8 font-semibold">{row.row}</span>
                  <div className="flex gap-1 flex-1">
                    {row.seats.map((seat) => (
                      <motion.button
                        key={seat.seat}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => handleSeatClick(row.row, seat.seat)}
                        disabled={seat.status === 'booked' || seat.status === 'locked'}
                        className={`w-8 h-8 rounded text-xs font-semibold text-white transition-all ${getSeatColor(seat, row.row)}`}
                        title={`${row.row}${seat.seat} - ₹${seat.price}`}
                      >
                        {seat.seat}
                      </motion.button>
                    ))}
                  </div>
                </div>
              ))}
              </div>
            )}
          </div>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-1">
          <div className="card sticky top-24">
            <h2 className="text-2xl font-bold mb-4">Order Summary</h2>

            <div className="mb-4">
              <p className="font-semibold">{bookingDetails.movie.title}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {bookingDetails.theaterName}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {bookingDetails.showtime}
              </p>
            </div>

            {/* Selected Seats */}
            <div className="mb-4">
              <h3 className="font-semibold mb-2">Seats ({selectedSeats.length})</h3>
              <div className="space-y-1">
                {selectedSeats.map((seat, idx) => (
                  <div key={idx} className="flex justify-between text-sm">
                    <span>{seat.row}{seat.seat} {seat.isPremium && '(Premium)'}</span>
                    <span>₹{seat.price}</span>
                  </div>
                ))}
                {selectedSeats.length === 0 && (
                  <p className="text-sm text-gray-500">No seats selected</p>
                )}
              </div>
            </div>

            {/* Food & Beverage */}
            <div className="mb-4">
              <h3 className="font-semibold mb-2">Food & Beverage</h3>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Popcorn</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setFoodBeverage({ ...foodBeverage, popcorn: Math.max(0, foodBeverage.popcorn - 1) })}
                      className="w-6 h-6 rounded bg-gray-200 dark:bg-gray-700"
                    >
                      -
                    </button>
                    <span>{foodBeverage.popcorn}</span>
                    <button
                      onClick={() => setFoodBeverage({ ...foodBeverage, popcorn: foodBeverage.popcorn + 1 })}
                      className="w-6 h-6 rounded bg-gray-200 dark:bg-gray-700"
                    >
                      +
                    </button>
                    <span className="text-sm">₹{foodBeverage.popcorn * 100}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Drinks</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setFoodBeverage({ ...foodBeverage, drinks: Math.max(0, foodBeverage.drinks - 1) })}
                      className="w-6 h-6 rounded bg-gray-200 dark:bg-gray-700"
                    >
                      -
                    </button>
                    <span>{foodBeverage.drinks}</span>
                    <button
                      onClick={() => setFoodBeverage({ ...foodBeverage, drinks: foodBeverage.drinks + 1 })}
                      className="w-6 h-6 rounded bg-gray-200 dark:bg-gray-700"
                    >
                      +
                    </button>
                    <span className="text-sm">₹{foodBeverage.drinks * 50}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Total */}
            <div className="border-t pt-4 mb-4">
              <div className="flex justify-between font-bold text-lg">
                <span>Total</span>
                <span>₹{calculateTotal()}</span>
              </div>
            </div>

            <button
              onClick={handleProceed}
              disabled={selectedSeats.length === 0}
              className="btn-primary w-full py-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Proceed to Payment
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SeatSelection;

