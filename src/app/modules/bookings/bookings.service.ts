import { Booking } from "@prisma/client";
import config from "../../../config";
import ApiError from "../../../errors/ApiErrors";
import prisma from "../../../shared/prisma";
import Stripe from "stripe";
<<<<<<< HEAD
import { createPaypalCheckout, getAccessToken, PAYPAL_API } from "../../../helpers/paypal";
import axios from "axios";
=======
import { startOfYear, endOfYear } from "date-fns";
>>>>>>> 1bdf99c27e699b8a5067d12ee41fe0102a9287dc

const stripe = new Stripe(config.stripe.stripe_secret as string);

const createBookingIntoDB = async (userId: string, bookingData: Booking) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });
  if (!user) {
    throw new ApiError(404, "User not found");
  }
  const existingService = await prisma.service.findUnique({
    where: { id: bookingData.serviceId },
  });
  if (!existingService) {
    throw new ApiError(404, "Service not found! Booking Failed.");
  }

  const conflictingBooking = await prisma.booking.findFirst({
    where: {
      serviceId: bookingData.serviceId,
      date: bookingData.date,
      status: { not: "CANCELLED" },
    },
  });

  if (conflictingBooking) {
    throw new ApiError(
      409,
      "Time slot already booked. Please choose another slot."
    );
  }

  const checkoutResponse = await createPaypalCheckout(existingService.price);

  const approvalLink = checkoutResponse.data.links.find(
    (link: any) => link.rel === "approve"
  )?.href;

  if (!approvalLink) {
    throw new Error(
      "Approval URL not generated. Payment creation may have failed."
    );
  }

  const booking = await prisma.booking.create({
    data: {
      ...bookingData,
      userId: userId,
    },
  });

  return {
    booking,
    approvalLink
  };
};

const captureOrder = async (orderId: string) => {
  const token = await getAccessToken();

  const captureRes = await axios.post(
    `${PAYPAL_API}/v2/checkout/orders/${orderId}/capture`,
    {},
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );

  const findBooking = await prisma.booking.findFirst({
    where: { paypalOrderId: orderId },
  });

  if (captureRes) {
    await prisma.booking.update({
      where: { id: findBooking?.id },
      data: {
        isPaymentConfirmed: true,
      },
    });
  }

  return;
};


const getBookingsFromDB = async (userId: string) => {
  const bookings = await prisma.booking.findMany({
    where: { userId },
    select: {
      id: true,
      date: true,
      startTime: true,
      price: true,
      status: true,
      service: {
        select: {
          id: true,
          serviceName: true,
          imageUrls: true,
        },
      },
    },
  });
  if (bookings.length < 1) {
    throw new ApiError(404, "No booking found");
  }
  return bookings;
};
const getBookingDetailsFromDB = async (bookingId: string) => {
  const bookings = await prisma.booking.findUnique({
    where: { id: bookingId },
    select: {
      id: true,
      date: true,
      startTime: true,
      phone: true,
      status: true,
      service: {
        select: {
          id: true,
          serviceName: true,
          imageUrls: true,
        },
      },
      user: {
        select: {
          username: true,
          email: true,
        },
      },
    },
  });

  if (!bookings) {
    throw new ApiError(404, "No booking found");
  }
  // const avgRating = await prisma.review.aggregate({
  //   where: {
  //     serviceId: bookings.service.id,
  //   },
  //   _avg: {
  //     rating: true,
  //   },
  // });
  // const avg = avgRating._avg.rating ?? 0;
  return {
    bookings,
    // serviceRating: avg,
  };
};

const getAllBookingsFromDB = async (page: number = 1) => {
  const limit = 10;
  const skip = (page - 1) * limit;
  const totalBookings = await prisma.booking.count();

  const totalPages = Math.ceil(totalBookings / limit);

  const bookings = await prisma.booking.findMany({
    skip: skip,
    take: limit,
    include: {
      user: {
        select: {
          username: true,
        },
      },
      service: {
        select: {
          id: true,
          serviceName: true,
          imageUrls: true,
        },
      },
    },
  });

  if (bookings.length < 1) {
    throw new ApiError(404, "Booking not found");
  }

  return {
    bookings,
    totalPages,
  };
};

const confirmBookingFromDB = async (bookingId: string) => {
  const existingBooking = await prisma.booking.findUnique({
    where: { id: bookingId },
  });
  if (!existingBooking) {
    throw new ApiError(404, "No Booking Found To Delete");
  }
  if (existingBooking.status == "CANCELLED") {
    throw new ApiError(404, "this booking is already cancelled");
  }

  const booking = await prisma.booking.update({
    where: { id: bookingId },
    data: { status: "COMPLETED" },
  });

  return {
    booking: booking,
  };
};

// const cancelBookingFromDB = async (bookingId: string) => {
const cancelBookingFromDB = async (bookingId: string) => {
  const existingBooking = await prisma.booking.findUnique({
    where: { id: bookingId },
  });
  if (!existingBooking) {
    throw new ApiError(404, "No Booking Found To Delete");
  }
  if (existingBooking.status == "COMPLETED") {
    throw new ApiError(404, "this booking is already completed");
  }

  const booking = await prisma.booking.update({
    where: { id: bookingId },
    data: { status: "CANCELLED" },
  });

  return {
    booking: booking,
  };
};

const getMonthlyEarnings = async () => {
  const currentYear = new Date().getFullYear();
  const startDate = startOfYear(new Date(currentYear, 0, 1));
  const endDate = endOfYear(new Date(currentYear, 11, 31));

  const bookings = await prisma.booking.findMany({
    where: {
      createdAt: {
        gte: startDate,
        lte: endDate,
      },
      // status: "COMPLETED",
    },
    select: {
      createdAt: true,
      price: true,
    },
  });

  const monthlyRevenue: { [key: number]: number } = {};
  for (let i = 0; i < 12; i++) {
    monthlyRevenue[i] = 0;
  }

  bookings.forEach((booking) => {
    const month = new Date(booking.createdAt).getMonth();
    monthlyRevenue[month] += Number(booking.price) || 0;
  });

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];

  const chartData = monthNames.map((month, index) => ({
    month,
    revenue: monthlyRevenue[index],
  }));

  return chartData;
};

const getServiceWiseBookingCount = async () => {
  const bookingCounts = await prisma.booking.groupBy({
    by: ['serviceId'],
    _count: {
      serviceId: true,
    }    
  });
 
  const serviceIds = bookingCounts.map((item) => item.serviceId); 
  const services = await prisma.service.findMany({
    where: {
      id: { in: serviceIds },
    },
    select: {
      id: true,
      serviceName: true,
    },
  });
  const serviceMap = new Map(services.map(s => [s.id, s.serviceName]));

  return bookingCounts.map(item => ({
    serviceName: serviceMap.get(item.serviceId) || 'Unknown',
    totalBookings: item._count.serviceId,
  }));
};


export const bookingService = {
  createBookingIntoDB,
  getAllBookingsFromDB,
  getBookingDetailsFromDB,
  getBookingsFromDB,
  confirmBookingFromDB,
  cancelBookingFromDB,
  getMonthlyEarnings,
  getServiceWiseBookingCount
};
