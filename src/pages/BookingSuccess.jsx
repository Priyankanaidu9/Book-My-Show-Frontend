import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../config/api';
import { QRCodeSVG } from 'qrcode.react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';

const BookingSuccess = () => {
  const { bookingId } = useParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBooking();
  }, [bookingId]);

  const fetchBooking = async () => {
    try {
      const response = await api.get(`/api/bookings/ticket/${bookingId}`);
      setBooking(response.data);
    } catch (error) {
      toast.error('Failed to fetch booking details');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const downloadPDF = async () => {
    const ticketElement = document.getElementById('ticket');
    if (!ticketElement) return;

    try {
      const canvas = await html2canvas(ticketElement, {
        scale: 2,
        useCORS: true
      });
      const imgData = canvas.toDataURL('image/png');

      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const pageHeight = 297;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;

      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`ticket-${bookingId}.pdf`);
      toast.success('Ticket downloaded successfully!');
    } catch (error) {
      toast.error('Failed to download PDF');
      console.error('Error:', error);
    }
  };

  const sendEmailNotification = () => {
    // Mock email notification
    toast.success('Email notification sent! (Mock)');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-xl">Booking not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen max-w-4xl mx-auto px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-8"
      >
        <div className="text-6xl mb-4">✅</div>
        <h1 className="text-4xl font-bold mb-2">Booking Confirmed!</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Your tickets have been booked successfully
        </p>
      </motion.div>

      <div id="ticket" className="card mb-6">
        <div className="grid md:grid-cols-2 gap-6">
          {/* Movie Info */}
          <div>
            <img
              src={booking.movieId.posterUrl}
              alt={booking.movieId.title}
              className="w-full h-64 object-cover rounded-lg mb-4"
            />
            <h2 className="text-2xl font-bold mb-2">{booking.movieId.title}</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              {booking.theaterId.name}
            </p>
            <div className="space-y-2 text-sm">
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
            </div>
          </div>

          {/* QR Code */}
          <div className="flex flex-col items-center justify-center">
            <div className="bg-white p-4 rounded-lg mb-4">
              <QRCodeSVG value={booking.qrCode} size={200} />
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 text-center">
              Show this QR code at the theater
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
              Booking ID: {booking._id}
            </p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <button
          onClick={downloadPDF}
          className="btn-primary px-6 py-3"
        >
          Download PDF Ticket
        </button>
        <button
          onClick={sendEmailNotification}
          className="btn-secondary px-6 py-3"
        >
          Send Email
        </button>
        <Link
          to="/my-bookings"
          className="btn-secondary px-6 py-3 text-center"
        >
          View All Bookings
        </Link>
      </div>
    </div>
  );
};

export default BookingSuccess;

