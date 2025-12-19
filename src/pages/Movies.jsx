import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../config/api';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { useCity } from '../hooks/useCity';

const Movies = () => {
  const selectedCity = useCity();
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('Now Showing');

  useEffect(() => {
    fetchMovies();
  }, [selectedCity, statusFilter]);

  const fetchMovies = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/movies?city=${selectedCity}&status=${statusFilter}`);
      setMovies(response.data);
    } catch (error) {
      toast.error('Failed to fetch movies');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredMovies = movies.filter(movie =>
    movie.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    movie.genre.some(g => g.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-4xl font-bold mb-8">Movies in {selectedCity}</h1>

      {/* Search and Filter */}
      <div className="mb-8 flex flex-col md:flex-row gap-4">
        <input
          type="text"
          placeholder="Search movies..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="input-field flex-1"
        />
        <div className="flex gap-2">
          <button
            onClick={() => setStatusFilter('Now Showing')}
            className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
              statusFilter === 'Now Showing'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100'
            }`}
          >
            Now Showing
          </button>
          <button
            onClick={() => setStatusFilter('Coming Soon')}
            className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
              statusFilter === 'Coming Soon'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100'
            }`}
          >
            Coming Soon
          </button>
        </div>
      </div>

      {/* Movies Grid */}
      {filteredMovies.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-xl text-gray-600 dark:text-gray-400">No movies found</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredMovies.map((movie) => (
            <Link key={movie._id} to={`/movie/${movie._id}`}>
              <motion.div
                whileHover={{ scale: 1.05 }}
                className="bg-white dark:bg-gray-800 rounded-lg overflow-hidden shadow-lg cursor-pointer"
              >
                <img
                  src={movie.posterUrl}
                  alt={movie.title}
                  className="w-full h-80 object-cover"
                />
                <div className="p-4">
                  <h3 className="font-bold text-lg mb-2 line-clamp-2">{movie.title}</h3>
                  <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400 mb-2">
                    <span>{movie.genre.join(', ')}</span>
                    <span className="flex items-center">
                      ⭐ {movie.rating}
                    </span>
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    {movie.duration} min
                  </div>
                </div>
              </motion.div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default Movies;

