import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../config/api';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useCity } from '../hooks/useCity';

const MovieDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const selectedCity = useCity();
  const { user } = useAuth();
  const [movie, setMovie] = useState(null);
  const [selectedTheater, setSelectedTheater] = useState(null);
  const [selectedShowtime, setSelectedShowtime] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMovieDetails();
  }, [id, selectedCity]);

  const fetchMovieDetails = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/movies/${id}?city=${selectedCity}`);
      setMovie(response.data);
    } catch (error) {
      toast.error('Failed to fetch movie details');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleProceed = () => {
    if (!user) {
      toast.error('Please login to book tickets');
      navigate('/login');
      return;
    }

    if (!selectedTheater || !selectedShowtime) {
      toast.error('Please select a theater and showtime');
      return;
    }

    // Store booking details in sessionStorage
    sessionStorage.setItem('bookingDetails', JSON.stringify({
      movieId: id,
      movie: movie,
      theaterId: selectedTheater._id,
      theaterName: selectedTheater.name,
      showtime: selectedShowtime,
      showDate: new Date().toISOString().split('T')[0]
    }));

    navigate('/seats');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-xl">Movie not found</p>
      </div>
    );
  }

  const showtimes = ['10:00', '13:00', '16:00', '19:00', '22:00'];

  return (
    <div className="min-h-screen max-w-7xl mx-auto px-4 py-8">
      <div className="grid md:grid-cols-2 gap-8 mb-8">
        <motion.img
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          src={movie.posterUrl}
          alt={movie.title}
          className="w-full rounded-lg shadow-lg"
        />
        <div>
          <h1 className="text-4xl font-bold mb-4">{movie.title}</h1>
          <div className="flex items-center gap-4 mb-4">
            <span className="flex items-center">
              ⭐ {movie.rating}
            </span>
            <span>{movie.duration} min</span>
            <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900 rounded-full text-sm">
              {movie.status}
            </span>
          </div>
          <div className="mb-4">
            <p className="text-gray-600 dark:text-gray-400 mb-2">
              <strong>Genre:</strong> {movie.genre.join(', ')}
            </p>
            <p className="text-gray-600 dark:text-gray-400">
              {movie.description || 'Experience the magic of cinema with this amazing movie.'}
            </p>
          </div>
        </div>
      </div>

      {/* Theaters and Showtimes */}
      <div className="card">
        <h2 className="text-2xl font-bold mb-6">Select Theater & Showtime</h2>
        <div className="space-y-6">
          {movie.theaters && movie.theaters.length > 0 ? (
            movie.theaters.map((theater) => (
              <div
                key={theater._id}
                className={`p-4 border-2 rounded-lg transition-all ${
                  selectedTheater?._id === theater._id
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/20'
                    : 'border-gray-200 dark:border-gray-700'
                }`}
              >
                <h3 className="text-xl font-semibold mb-4">{theater.name}</h3>
                <div className="flex flex-wrap gap-2">
                  {showtimes.map((time) => (
                    <button
                      key={time}
                      onClick={() => {
                        setSelectedTheater(theater);
                        setSelectedShowtime(time);
                      }}
                      className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                        selectedTheater?._id === theater._id && selectedShowtime === time
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600'
                      }`}
                    >
                      {time}
                    </button>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <p className="text-center text-gray-600 dark:text-gray-400">
              No theaters available for this movie in {selectedCity}
            </p>
          )}
        </div>

        {selectedTheater && selectedShowtime && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6"
          >
            <button
              onClick={handleProceed}
              className="btn-primary w-full py-3 text-lg"
            >
              Proceed to Seat Selection
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default MovieDetails;

