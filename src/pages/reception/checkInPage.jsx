import { useState, useEffect } from "react";
import { getApi, postApi } from "../../utils/api";
import toast from "react-hot-toast";
// import { stayService } from "../../services/reception/stayService";
import { HiOutlineLogin } from "react-icons/hi";

export default function CheckInPage() {
  const [arrivals, setArrivals] = useState([]);
  const [selectedReservation, setSelectedReservation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    getApi(
      "/reception/arrivals/today",
      (res) => {
        console.log(res, "todays arrival");
        setArrivals(res.data.data);
      },
      (err) => {
        console.log(err, "error from check in");
      },
    );
  }, []);

  // const handleCheckIn = async () => {
  //   if (!selectedReservation) return toast.error("Please select a reservation");
  //   setLoading(true);

  //   const payload = {
  //     reservationId: selectedReservation._id,
  //     roomId: selectedReservation.room?._id,
  //     checkInDate: new Date().toISOString(),
  //     expectedCheckOutDate: selectedReservation.checkOutDate,
  //   };
  //   // console.log(payload, "payload for check in");
  //   try {
  //     postApi(
  //       "/reception/check-in",
  //       payload,
  //       (resp) => {
  //         console.log(resp, "response from check in");
  //         setSuccess("Check-in posted successfully");
  //       },
  //       (err) => {
  //         console.log(err.message, "error from check in");
  //         setError("Error in posting check-in");
  //       },
  //     );

  //     getApi(
  //       "/reception/arrivals/today",
  //       (resp) => {
  //         // console.log(resp, "response from checkin arrival");
  //         setArrivals(resp.data.data);
  //       },
  //       (error) => {
  //         console.log(error, "error from check-in");
  //       },
  //     );
  //     setSelectedReservation(null);
  //   } catch (error) {
  //     setError(error.response?.data?.message || "Check-in failed");
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  const handleCheckIn = async () => {
    if (!selectedReservation) return toast.error("Please select a reservation");

    setLoading(true);
    setError(""); // Clear previous errors
    setSuccess(""); // Clear previous success

    const payload = {
      reservationId: selectedReservation._id,
      roomId: selectedReservation.room?._id,
      checkInDate: new Date().toISOString(),
      expectedCheckOutDate: selectedReservation.checkOutDate,
    };

    try {
      postApi(
        "/reception/check-in",
        payload,
        (resp) => {
          console.log(resp, "response from check in");
          setSuccess("Check-in posted successfully");

          // Refresh the arrivals list so the checked-in guest disappears
          getApi(
            "/reception/arrivals/today",
            (refreshResp) => setArrivals(refreshResp.data.data),
            (refreshErr) =>
              console.log(refreshErr, "error refreshing arrivals"),
          );

          // setSelectedReservation(null);
        },
        (err) => {
          console.log(err.response?.data?.message, "error from check in");

          // ✅ THE FIX: Extract the actual message from the backend response
          const errorMessage =
            err.response?.data?.message || "Error in posting check-in";

          setError(errorMessage);
          // toast.error(errorMessage); // Show it as a toast for better visibility
        },
      );
    } catch (error) {
      const errorMessage = error.response?.data?.message || "Check-in failed";
      setError(errorMessage);
      // toast.error(errorMessage);
    } finally {
      setLoading(false);
      setSelectedReservation(null);
    }
  };

  if (success) {
    setTimeout(() => setSuccess(""), 3000);
  }

  if (error) {
    setTimeout(() => setError(""), 5000);
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Check-In Desk</h1>
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}
      {success && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
          {success}
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Arrivals List */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200">
          <div className="p-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800">
              Today's Expected Arrivals
            </h2>
          </div>
          <div className="divide-y divide-slate-100 max-h-155 overflow-y-auto">
            {arrivals.length === 0 ? (
              <p className="p-6 text-center text-slate-500">
                No arrivals expected today.
              </p>
            ) : (
              arrivals.map((res) => (
                <div
                  key={res._id}
                  onClick={() => setSelectedReservation(res)}
                  className={`p-4 cursor-pointer transition-colors ${selectedReservation?._id === res._id ? "bg-primary-50 border-l-4 border-primary-500" : "hover:bg-slate-50"}`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium text-slate-800">
                        {res.guest?.firstName} {res.guest?.lastName}
                      </p>
                      <p className="text-sm text-slate-500">
                        Res: {res.reservationNumber} • Room:{" "}
                        {res.room?.roomNumber || "Unassigned"}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-1 ${res.status === "CHECKED_IN" ? "bg-green-100 text-green-700" : "bg-sky-100 text-sky-700"} text-xs rounded-full`}
                    >
                      {res.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Check-In Action Panel */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 h-fit sticky top-8">
          <h2 className="font-semibold text-slate-800 mb-4">
            Check-In Details
          </h2>
          {selectedReservation ? (
            <div className="space-y-4">
              <div className="bg-slate-50 p-4 rounded-lg space-y-2 text-sm">
                <p>
                  <span className="font-medium text-slate-700">Guest:</span>{" "}
                  {selectedReservation.guest?.firstName}{" "}
                  {selectedReservation.guest?.lastName}
                </p>
                <p>
                  <span className="font-medium text-slate-700">Phone:</span>{" "}
                  {selectedReservation.guest?.phone}
                </p>
                <p>
                  {console.log(selectedReservation, "inside ccc")}
                  <span className="font-medium text-slate-700">Room:</span>{" "}
                  {selectedReservation.room?.roomNumber || "Not Assigned"}
                </p>
                <p>
                  <span className="font-medium text-slate-700">Nights:</span>{" "}
                  {selectedReservation.numberOfNights}
                </p>
              </div>
              <button
                onClick={handleCheckIn}
                disabled={loading || !selectedReservation.room}
                className="w-full bg-emerald-600 text-white py-3 rounded-lg font-medium hover:bg-emerald-700 disabled:bg-slate-300 flex items-center justify-center gap-2"
              >
                <HiOutlineLogin />{" "}
                {loading ? "Processing..." : "Confirm Check-In"}
              </button>
              {!selectedReservation.room && (
                <p className="text-xs text-rose-600 text-center">
                  Room must be assigned before check-in.
                </p>
              )}
            </div>
          ) : (
            <p className="text-slate-500 text-sm text-center py-8">
              Select a guest from the list to begin check-in.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
