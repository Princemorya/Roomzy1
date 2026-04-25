import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { Home, Calendar, Clock, CheckCircle2, XCircle, Search, IndianRupee } from 'lucide-react';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '@/src/lib/firebase';
import { useAuth } from '@/src/contexts/AuthContext';
import { Booking, BookingStatus, Property } from '@/src/types';
import { cn } from '@/src/lib/utils';

export default function TenantDashboard() {
  const location = useLocation();

  const navItems = [
    { name: 'My Bookings', path: '/tenant', icon: Home },
    { name: 'Payment History', path: '/tenant/payments', icon: IndianRupee },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-3xl font-extrabold text-neutral-900">Tenant Dashboard</h1>
        <div className="flex gap-2">
          {navItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all",
                location.pathname === item.path 
                  ? "bg-orange-600 text-white shadow-lg shadow-orange-100" 
                  : "bg-white text-neutral-500 border border-neutral-100 hover:border-orange-200 hover:text-orange-600"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.name}
            </Link>
          ))}
        </div>
      </div>

      <Routes>
        <Route path="/" element={<BookingsList />} />
        <Route path="/payments" element={<div className="rounded-3xl border border-neutral-100 bg-white p-20 text-center text-neutral-500 font-medium">Payment gateway history coming soon.</div>} />
      </Routes>
    </div>
  );
}

function BookingsList() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<(Booking & { property?: Property })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBookings = async () => {
      if (!user) return;
      try {
        const q = query(collection(db, 'bookings'), where('tenantId', '==', user.uid));
        const snap = await getDocs(q);
        const bookingData = await Promise.all(snap.docs.map(async d => {
          const b = { id: d.id, ...d.data() } as Booking;
          const propSnap = await getDoc(doc(db, 'properties', b.propertyId));
          return { ...b, property: propSnap.exists() ? propSnap.data() as Property : undefined };
        }));
        setBookings(bookingData.sort((a, b) => b.createdAt - a.createdAt));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchBookings();
  }, [user]);

  if (loading) return <div className="flex py-20 justify-center"><div className="h-10 w-10 animate-spin rounded-full border-4 border-orange-600 border-t-transparent" /></div>;

  return (
    <div className="grid gap-6">
      {bookings.length > 0 ? (
        bookings.map(booking => <BookingCard key={booking.id} booking={booking} />)
      ) : (
        <div className="rounded-3xl border border-neutral-100 bg-white p-20 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-neutral-50 text-neutral-400">
            <Calendar className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-neutral-900">No bookings yet</h2>
          <p className="mt-2 text-neutral-500">Explore rooms and start your first booking!</p>
          <Link to="/search" className="mt-8 inline-block rounded-xl bg-orange-600 px-8 py-3 font-bold text-white hover:bg-orange-700">
            Browse Properties
          </Link>
        </div>
      )}
    </div>
  );
}

function BookingCard({ booking }: { booking: Booking & { property?: Property }; key?: React.Key }) {
  const statusColors = {
    [BookingStatus.PENDING]: 'bg-amber-50 text-amber-600 border-amber-100',
    [BookingStatus.CONFIRMED]: 'bg-green-50 text-green-600 border-green-100',
    [BookingStatus.CANCELLED]: 'bg-red-50 text-red-600 border-red-100',
    [BookingStatus.COMPLETED]: 'bg-blue-50 text-blue-600 border-blue-100',
  };

  const getStatusIcon = (status: BookingStatus) => {
    switch(status) {
      case BookingStatus.PENDING: return <Clock className="h-4 w-4" />;
      case BookingStatus.CONFIRMED: return <CheckCircle2 className="h-4 w-4" />;
      case BookingStatus.CANCELLED: return <XCircle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  return (
    <div className="flex flex-col gap-6 rounded-3xl border border-neutral-100 bg-white p-6 transition-all hover:shadow-lg sm:flex-row sm:items-center">
      <div className="h-32 w-full flex-shrink-0 overflow-hidden rounded-2xl sm:h-24 sm:w-24">
        <img 
          src={booking.property?.images[0] || 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&q=80&w=400'} 
          className="h-full w-full object-cover"
          alt="property"
        />
      </div>
      
      <div className="flex-grow space-y-1">
        <div className="flex items-center gap-2">
          <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-bold uppercase tracking-wider", statusColors[booking.status])}>
            {getStatusIcon(booking.status)}
            {booking.status}
          </span>
          <span className="text-xs font-medium text-neutral-400">
            Ref: #{booking.id.slice(0, 8)}
          </span>
        </div>
        <h3 className="text-lg font-bold text-neutral-900">{booking.property?.title || 'Unknown Property'}</h3>
        <p className="text-sm text-neutral-500 font-medium">Booked on {new Date(booking.createdAt).toLocaleDateString()}</p>
      </div>

      <div className="flex flex-col items-end gap-2 border-t pt-4 sm:border-none sm:pt-0">
        <div className="text-xl font-extrabold text-neutral-900">₹{booking.amount.toLocaleString()}</div>
        {booking.status === BookingStatus.CONFIRMED && (
          <button className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-bold text-white hover:bg-orange-700">
            Pay Now
          </button>
        )}
      </div>
    </div>
  );
}
