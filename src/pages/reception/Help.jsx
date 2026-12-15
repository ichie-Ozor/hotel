import { Link } from "react-router-dom";
import {
  PageHeader,
  Panel,
  SectionTitle,
  buttonPrimary,
} from "./components/ReceptionWidgets";
import {
  HiOutlineUserAdd,
  HiOutlineCalendar,
  HiOutlineLogin,
  HiOutlineLogout,
  HiOutlineCash,
  HiOutlineKey,
} from "react-icons/hi";

const TASKS = [
  {
    icon: HiOutlineUserAdd,
    title: "Register a new guest",
    steps: [
      "Open Guests.",
      "Press Register New Guest.",
      "Fill in the name and phone number first.",
      "Press Continue to add more details, then Save Guest.",
    ],
    to: "/reception/guests",
  },
  {
    icon: HiOutlineCalendar,
    title: "Create a reservation",
    steps: [
      "Open Reservations and press New Reservation.",
      "Choose the guest, the dates and an available room.",
      "Check the total and press Confirm Reservation.",
    ],
    to: "/reception/reservations/new",
  },
  {
    icon: HiOutlineLogin,
    title: "Check in a guest",
    steps: [
      "Open Check In.",
      "Choose Reserved Guest or Walk-in Guest.",
      "Find the guest, check the summary, then press Complete Check-In.",
    ],
    to: "/reception/check-in",
  },
  {
    icon: HiOutlineCash,
    title: "Receive a payment",
    steps: [
      "Open Current Guests and press Manage Stay for the guest.",
      "Press Receive Payment.",
      "Enter the amount and press Save Payment.",
      "Print the receipt if the guest asks for one.",
    ],
    to: "/reception/current-guests",
  },
  {
    icon: HiOutlineKey,
    title: "Move a guest to another room",
    steps: [
      "Open Current Guests and press Manage Stay.",
      "Press Transfer Room.",
      "Pick a free room and press Transfer Guest.",
    ],
    to: "/reception/current-guests",
  },
  {
    icon: HiOutlineLogout,
    title: "Check out a guest",
    steps: [
      "Open Check Out and find the guest.",
      "Check the bill and the amount remaining.",
      "Receive payment, then press Complete Checkout.",
    ],
    to: "/reception/check-out",
  },
];

export default function ReceptionHelp() {
  return (
    <div>
      <PageHeader
        title="Help"
        description="Short guides for the tasks you do at the front desk."
        actions={
          <Link to="/reception/dashboard" className={buttonPrimary}>
            Back to dashboard
          </Link>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {TASKS.map((task) => (
          <Panel key={task.title}>
            <SectionTitle>{task.title}</SectionTitle>
            <div className="p-4 space-y-3">
              <span className="inline-flex w-10 h-10 rounded-lg bg-primary-50 text-primary-700 items-center justify-center">
                <task.icon className="w-6 h-6" />
              </span>
              <ol className="list-decimal list-inside space-y-1 text-sm text-slate-700">
                {task.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <Link
                to={task.to}
                className="inline-block text-sm font-semibold text-primary-700 hover:text-primary-800"
              >
                Go to the page
              </Link>
            </div>
          </Panel>
        ))}
      </div>

      <Panel className="mt-5">
        <SectionTitle>Colours on the room board</SectionTitle>
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-slate-700">
          <p><span className="font-semibold">Green</span> means the room is free.</p>
          <p><span className="font-semibold">Red</span> means a guest is inside.</p>
          <p><span className="font-semibold">Blue</span> means a booking is expected.</p>
          <p><span className="font-semibold">Orange</span> means the room needs cleaning.</p>
          <p><span className="font-semibold">Purple</span> means repair work is going on.</p>
          <p><span className="font-semibold">Grey</span> means the room cannot be sold.</p>
        </div>
      </Panel>
    </div>
  );
}
