# Smart Campus Room Availability

A web app for finding campus rooms that fit your group and checking whether a room is available for a selected time slot.

## Features

- Filter rooms by attendee capacity and required equipment.
- Check availability against the room's existing bookings.
- Validate the requested time range, booking duration, and room status.
- Adjust the reference time and toggle a room's blocked status for the demo.
- Reset the app to its default demo data.

The app uses sample room and booking data from `src/data/mockRooms.ts`. It checks availability but does not create or save bookings.

## Getting Started

Install the dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

## Available Scripts

- `npm run dev` — start the Vite development server.
- `npm run build` — create a production build.
- `npm run preview` — preview the production build locally.
- `npm run lint` — run ESLint.
- `npm run typecheck` — check the application TypeScript types.
- `npm test` — run the test suite with Vitest.

## Booking Validation

- The start time must be after the reference time and before the end time.
- The end time must be no later than 24:00.
- Bookings can be up to 120 minutes long.
- Blocked rooms and time slots that overlap existing bookings are unavailable. Bookings may touch at their endpoints.
- A room must have enough capacity and all selected equipment.