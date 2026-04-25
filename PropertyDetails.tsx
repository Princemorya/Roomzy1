import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  MapPin, IndianRupee, Wifi, Coffee, Shield, CheckCircle2, 
  MessageSquare, Calendar, ChevronLeft, Star, User, Map as MapIcon
} from 'lucide-react';
import { doc, getDoc, collection, addDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import { useAuth } from '@/src/contexts/AuthContext';
import { Property, BookingStatus, UserRole } from '@/src/types';
import { cn } from '@/src/lib/utils';
import PropertyMap from '@/src/components/PropertyMap';

export default function PropertyDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [property, setProperty] = useState<Property | null>(null);
  const [owner, setOwner] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);

  useEffect(() => {
    const fetchDetails = async () => {
      if (!id) return;
      try {
        const propSnap = await getDoc(doc(db, 'properties', id));
        if (propSnap.exists()) {
          const data = propSnap.data() as Property;
          setProperty({ id: propSnap.id, ...data });
          
          // Fetch owner details
          const ownerSnap = await getDoc(doc(db, 'users', data.ownerId));
          if (ownerSnap.exists()) {
            setOwner(ownerSnap.data());
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [id]);

  const handleBookNow = async () => {
    if (!user) return navigate('/login');
    if (profile?.role !== UserRole.TENANT) return alert("Only tenants can book rooms.");
    
    setBookingLoading(true);
    try {
      await addDoc(collection(db, 'bookings'), {
        propertyId: id,
        tenantId: user.uid,
        ownerId: property?.ownerId,
        status: BookingStatus.PENDING,
        amount: property?.price,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        createdAt: Date.now()
      });
      alert("Booking request sent successfully!");
      navigate('/tenant/bookings');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'bookings');
    } finally {
      setBookingLoading(false);
    }
  };

  const handleMessageOwner = async () => {
    if (!user) return navigate('/login');
    // Implement chat initialization logic
    navigate('/messages');
  };

  if (loading) return <div className="flex h-96 items-center justify-center"><div className="h-10 w-10 animate-spin rounded-full border-4 border-orange-600 border-t-transparent" /></div>;
  if (!property) return <div className="text-center py-20">Property not found.</div>;

  return (
    <div className="mx-auto max-w-6xl">
      <button 
        onClick={() => navigate(-1)}
        className="mb-6 flex items-center gap-2 text-sm font-bold text-neutral-500 hover:text-neutral-900"
      >
        <ChevronLeft className="h-4 w-4" />
        Back to search
      </button>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
        {/* Left Column: Images & Details */}
        <div className="lg:col-span-2 space-y-8">
          <div className="grid grid-cols-2 gap-4 lg:h-[400px]">
            <img 
              src={property.images[0] || 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&q=80&w=1200'} 
              className={cn("h-full w-full rounded-3xl object-cover", property.images.length > 1 ? "col-span-2 lg:col-span-1" : "col-span-2")}
              alt="main"
            />
            {property.images.length > 1 && (
              <div className="hidden grid-rows-2 gap-4 lg:grid">
                <img src={property.images[1] || 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&q=80&w=600'} className="h-full w-full rounded-3xl object-cover" alt="alt1" />
                <img src={property.images[2] || property.images[0]} className="h-full w-full rounded-3xl object-cover" alt="alt2" />
              </div>
            )}
            {property.images.length > 3 && (
              <div className="col-span-2 grid grid-cols-4 gap-4 mt-4">
                {property.images.slice(3).map((img, idx) => (
                  <img key={idx} src={img} className="h-24 w-full rounded-xl object-cover cursor-pointer hover:opacity-80 transition-all shadow-sm" alt={`thumb-${idx}`} />
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-orange-600">
              <Star className="h-4 w-4 fill-orange-600" />
              {property.rating || 'New'} Listing
            </div>
            <h1 className="mt-2 text-4xl font-extrabold text-neutral-900">{property.title}</h1>
            <div className="mt-4 flex items-center gap-4 text-neutral-500">
              <div className="flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                {property.address}
              </div>
            </div>
          </div>

          <div className="border-t border-neutral-100 pt-8">
            <h2 className="text-xl font-bold text-neutral-900">About this place</h2>
            <p className="mt-4 leading-relaxed text-neutral-600">{property.description}</p>
          </div>

          <div className="border-t border-neutral-100 pt-8">
            <h2 className="text-xl font-bold text-neutral-900">Amenities</h2>
            <div className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-3">
              {property.amenities.map(amenity => (
                <div key={amenity} className="flex items-center gap-3 text-neutral-600">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <span className="font-medium">{amenity}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-neutral-100 pt-8">
            <h2 className="text-xl font-bold text-neutral-900 flex items-center gap-2">
              <MapIcon className="h-5 w-5 text-orange-600" />
              Location
            </h2>
            <div className="mt-6 h-80 w-full overflow-hidden rounded-3xl border border-neutral-100">
              <PropertyMap 
                properties={[property]} 
                center={property.location.lat && property.location.lng ? [property.location.lat, property.location.lng] : undefined}
                zoom={15}
              />
            </div>
            <p className="mt-4 text-sm text-neutral-500 italic flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              Approximate location in {property.location.area}, {property.location.city}
            </p>
          </div>
        </div>

        {/* Right Column: Booking Card */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 rounded-3xl border border-neutral-100 bg-white p-8 shadow-2xl shadow-neutral-100">
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-extrabold text-neutral-900">₹{property.price.toLocaleString()}</span>
              <span className="text-neutral-500">/ month</span>
            </div>

            <div className="mt-8 space-y-4">
              <div className="rounded-xl border border-neutral-200 p-4">
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-neutral-400" />
                  <div className="flex flex-col">
                    <span className="text-xs font-bold uppercase text-neutral-400 tracking-wider">Availability</span>
                    <span className="text-sm font-bold text-neutral-700">{property.isAvailable ? 'Immediate Possession' : 'Occupied'}</span>
                  </div>
                </div>
              </div>
            </div>

            <button 
              onClick={handleBookNow}
              disabled={bookingLoading || !property.isAvailable}
              className="mt-8 w-full rounded-2xl bg-orange-600 py-4 font-bold text-white transition-all hover:bg-orange-700 disabled:opacity-50"
            >
              {bookingLoading ? 'Processing...' : 'Reserve Now'}
            </button>

            <button 
              onClick={handleMessageOwner}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-neutral-900 py-4 font-bold text-neutral-900 transition-all hover:bg-neutral-900 hover:text-white"
            >
              <MessageSquare className="h-5 w-5" />
              Chat with Owner
            </button>

            <p className="mt-6 text-center text-xs text-neutral-400">
              You won't be charged yet. UPI details will be provided after booking request acceptance.
            </p>

            {/* Owner Info */}
            {owner && (
              <div className="mt-8 border-t border-neutral-100 pt-8">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-50 text-orange-600 font-bold">
                    {owner.displayName[0]}
                  </div>
                  <div>
                    <h3 className="font-bold text-neutral-900">{owner.displayName}</h3>
                    <p className="text-xs text-neutral-500">Hosted since {new Date(owner.createdAt).getFullYear()}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
