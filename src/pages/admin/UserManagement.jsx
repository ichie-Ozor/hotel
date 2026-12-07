import { useState, useEffect } from "react";
import { userService } from "../../services/adminService";
import toast from "react-hot-toast";
import {
  HiOutlinePlus,
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlineMail,
} from "react-icons/hi";

// ==========================================
// 1. DEFINE PERMISSION MAPPINGS
// ==========================================
const ROLE_PERMISSIONS = {
  RECEPTIONIST: [
    "reception.dashboard.view",
    "reception.guests.view",
    "reception.reservations.view",
    "reception.checkin.view",
    "reception.checkout.view",
  ],
  RESTAURANT: [
    "restaurant.dashboard.view",
    "restaurant.pos.view",
    "restaurant.tables.view",
    "restaurant.tables.update",
    "restaurant.sections.view",
    "restaurant.menu.view",
    "restaurant.orders.view",
    "restaurant.orders.create",
    "restaurant.orders.update",
    "restaurant.orders.sendToKitchen",
    "restaurant.orders.cancel",
    "restaurant.orders.close",
    "restaurant.orders.transfer",
    "restaurant.orders.merge",
    "restaurant.orders.split",
    "restaurant.orders.discount",
    "restaurant.payments.view",
    "restaurant.payments.create",
    "restaurant.reservations.view",
    "restaurant.reservations.create",
    "restaurant.reservations.update",
    "restaurant.reports.view",
  ],
  KITCHEN: {
    kitchen_manager: [
      "kitchen.dashboard.view",
      "kitchen.orders.view",
      "kitchen.orders.accept",
      "kitchen.orders.start",
      "kitchen.orders.ready",
      "kitchen.orders.complete",
      "kitchen.station.manage",
      "kitchen.menu.view",
      "kitchen.menu.update",
      "kitchen.recipe.view",
      "kitchen.recipe.create",
      "kitchen.ingredient.view",
      "kitchen.ingredient.create",
      "kitchen.ingredient.update",
      "kitchen.ingredient.delete",
      "kitchen.waste.create",
      "kitchen.waste.approve",
      "kitchen.reports.view",
      "kitchen.settings.manage",
    ],
    head_chef: [
      "kitchen.dashboard.view",
      "kitchen.orders.view",
      "kitchen.orders.accept",
      "kitchen.orders.start",
      "kitchen.orders.ready",
      "kitchen.station.manage",
      "kitchen.menu.view",
      "kitchen.recipe.view",
      "kitchen.recipe.create",
      "kitchen.ingredient.view",
      "kitchen.waste.create",
      "kitchen.reports.view",
    ],
    chef: [
      "kitchen.dashboard.view",
      "kitchen.orders.view",
      "kitchen.orders.accept",
      "kitchen.orders.start",
      "kitchen.orders.ready",
      "kitchen.menu.view",
      "kitchen.recipe.view",
      "kitchen.ingredient.view",
    ],
    cook: [
      "kitchen.dashboard.view",
      "kitchen.orders.view",
      "kitchen.orders.accept",
      "kitchen.orders.start",
      "kitchen.orders.ready",
      "kitchen.menu.view",
    ],
    kitchen_assistant: ["kitchen.orders.view", "kitchen.orders.ready"],
    pastry_chef: [
      "kitchen.dashboard.view",
      "kitchen.orders.view",
      "kitchen.orders.accept",
      "kitchen.orders.start",
      "kitchen.orders.ready",
      "kitchen.recipe.view",
      "kitchen.ingredient.view",
    ],
    grill_chef: [
      "kitchen.dashboard.view",
      "kitchen.orders.view",
      "kitchen.orders.accept",
      "kitchen.orders.start",
      "kitchen.orders.ready",
      "kitchen.ingredient.view",
    ],
    kitchen_steward: [
      "kitchen.orders.view",
      "kitchen.orders.ready",
      "kitchen.ingredient.view",
    ],
    kitchen_supervisor: [
      "kitchen.dashboard.view",
      "kitchen.orders.view",
      "kitchen.orders.accept",
      "kitchen.orders.start",
      "kitchen.orders.ready",
      "kitchen.station.manage",
      "kitchen.menu.view",
      "kitchen.recipe.view",
      "kitchen.ingredient.view",
      "kitchen.waste.create",
    ],
  },
  BAR: [
    "bar.dashboard.view",
    "bar.counters.view",
    "bar.menu.view",
    "bar.menu.create",
    "bar.menu.update",
    "bar.orders.view",
    "bar.orders.create",
    "bar.orders.update",
    "bar.orders.prepare",
    "bar.orders.ready",
    "bar.orders.serve",
    "bar.orders.cancel",
    "bar.stock.view",
    "bar.stock.request",
    "bar.wastage.view",
    "bar.wastage.create",
    "bar.payments.view",
    "bar.payments.create",
    "bar.discounts.apply",
    "bar.complimentary.create",
    "bar.reports.view",
  ],
  LAUNDRY: [
    "laundry.dashboard.view",
    "laundry.orders.view",
    "laundry.orders.update",
  ],
  MANAGER: [
    "manager.dashboard.view",
    "manager.reports.view",
    "manager.staff.view",
  ],
  ADMIN: ["admin.users.manage", "admin.settings.manage", "admin.reports.view"],
  SUPER_ADMIN: [
    "admin.users.manage",
    "admin.settings.manage",
    "admin.reports.view",
    "system.all.access",
  ],
};

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    role: "RECEPTIONIST",
    kitchenRole: "",
    barRole: "",
    permissions: [],
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await userService.getUsers();
      setUsers(res.data.data);
    } catch (error) {
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // 2. DYNAMIC PERMISSION UPDATER
  // ==========================================
  const updatePermissionsBasedOnRole = (
    role,
    kitchenRole,
    currentPermissions,
  ) => {
    if (role === "KITCHEN" && kitchenRole) {
      return ROLE_PERMISSIONS.KITCHEN[kitchenRole] || [];
    }
    return ROLE_PERMISSIONS[role] || [];
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form };

      // FORCE correct permissions right before sending (handles both Create and Edit)
      payload.permissions = updatePermissionsBasedOnRole(
        payload.role,
        payload.kitchenRole,
        payload.permissions,
      );

      // Clean up payload: remove kitchenRole if not KITCHEN
      if (payload.role !== "KITCHEN") {
        delete payload.kitchenRole;
      }
      if (payload.role !== "BAR") {
        delete payload.barRole;
      }

      // Don't send empty password on edit (backend should ignore if missing/empty)
      if (editingUser && !payload.password) {
        delete payload.password;
      }

      console.log("✅ Final payload being sent to backend:", payload);

      if (editingUser) {
        await userService.updateUser(editingUser._id, payload);
        toast.success("User updated successfully");
      } else {
        await userService.createUser(payload);
        toast.success("User created successfully");
      }

      setShowModal(false);
      setEditingUser(null);
      setForm({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        role: "RECEPTIONIST",
        kitchenRole: "",
        barRole: "",
        permissions: [],
      });
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.message || "Operation failed");
    }
  };

  const handleEdit = (user) => {
    const safeKitchenRole = Array.isArray(user.kitchenRole || user.kitchenRoles)
      ? (user.kitchenRole || user.kitchenRoles)[0]
      : user.kitchenRole || user.kitchenRoles || "";

    setEditingUser(user);
    setForm({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      password: "",
      role: user.role,
      kitchenRole: safeKitchenRole,
      barRole: user.barRole || "",
      // Load existing permissions, but they will be overwritten if role changes
      permissions:
        user.permissions ||
        updatePermissionsBasedOnRole(user.role, safeKitchenRole, []),
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to deactivate this user?"))
      return;
    try {
      await userService.deleteUser(id);
      toast.success("User deactivated");
      fetchUsers();
    } catch (error) {
      toast.error("Failed to delete user");
    }
  };

  // ==========================================
  // 3. HANDLE ROLE CHANGE (Updates permissions instantly)
  // ==========================================
  const handleRoleChange = (e) => {
    const newRole = e.target.value;
    const newPermissions = updatePermissionsBasedOnRole(
      newRole,
      form.kitchenRole,
      form.permissions,
    );

    setForm((prev) => ({
      ...prev,
      role: newRole,
      kitchenRole: newRole === "KITCHEN" ? prev.kitchenRole : "",
      barRole: newRole === "BAR" ? prev.barRole : "",
      permissions: newPermissions, // Instantly update permissions in form state
    }));
  };

  if (loading)
    return (
      <div className="text-center py-12 text-slate-500">Loading users...</div>
    );

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <h1 className="text-2xl font-bold text-slate-800">User Management</h1>
        <button
          onClick={() => {
            setShowModal(true);
            setEditingUser(null);
            setForm({
              firstName: "",
              lastName: "",
              email: "",
              password: "",
              role: "RECEPTIONIST",
              kitchenRole: "",
              barRole: "",
              permissions: [],
            });
          }}
          className="w-full sm:w-auto bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 flex items-center justify-center gap-2 transition-colors"
        >
          <HiOutlinePlus /> Add User
        </button>
      </div>

      {/* MOBILE VIEW: Card Layout */}
      <div className="md:hidden space-y-4">
        {users.map((user) => (
          <div
            key={user._id}
            className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm"
          >
            <div className="flex justify-between items-start mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold">
                  {user.firstName?.[0]}
                  {user.lastName?.[0]}
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800">
                    {user.firstName} {user.lastName}
                  </h3>
                  <div className="flex items-center gap-1 text-sm text-slate-500">
                    <HiOutlineMail className="w-3.5 h-3.5" /> {user.email}
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(user)}
                  className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                >
                  <HiOutlinePencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(user._id)}
                  className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                >
                  <HiOutlineTrash className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-slate-100">
              <span className="px-2.5 py-1 bg-primary-50 text-primary-700 text-xs rounded-full font-medium border border-primary-100">
                {user.role}
                {(user.kitchenRole || user.kitchenRoles) && (
                  <span className="text-slate-500 font-normal">
                    -{" "}
                    {Array.isArray(user.kitchenRole || user.kitchenRoles)
                      ? (user.kitchenRole || user.kitchenRoles)
                          .map((r) => String(r).replace(/_/g, " "))
                          .join(", ")
                      : String(user.kitchenRole || user.kitchenRoles).replace(
                          /_/g,
                          " ",
                        )}
                  </span>
                )}
              </span>
              <span
                className={`px-2.5 py-1 text-xs rounded-full font-medium border ${user.isActive ? "bg-emerald-50 text-emerald-700 border-emerald-100" : "bg-rose-50 text-rose-700 border-rose-100"}`}
              >
                {user.isActive ? "Active" : "Inactive"}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* DESKTOP VIEW: Table Layout */}
      <div className="hidden md:block bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className="px-6 py-3">Name</th>
                <th className="px-6 py-3">Email</th>
                <th className="px-6 py-3">Role</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => (
                <tr
                  key={user._id}
                  className="hover:bg-slate-50 transition-colors"
                >
                  <td className="px-6 py-4 font-medium text-slate-800">
                    {user.firstName} {user.lastName}
                  </td>
                  <td className="px-6 py-4 text-slate-600">{user.email}</td>
                  <td className="px-6 py-4">
                    <span className="px-2.5 py-1 bg-primary-50 text-primary-700 text-xs rounded-full font-medium border border-primary-100">
                      {user.role}
                      {(user.kitchenRole || user.kitchenRoles) && (
                        <span className="text-slate-500 font-normal">
                          -{" "}
                          {Array.isArray(user.kitchenRole || user.kitchenRoles)
                            ? (user.kitchenRole || user.kitchenRoles)
                                .map((r) => String(r).replace(/_/g, " "))
                                .join(", ")
                            : String(
                                user.kitchenRole || user.kitchenRoles,
                              ).replace(/_/g, " ")}
                        </span>
                      )}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-2.5 py-1 text-xs rounded-full font-medium border ${user.isActive ? "bg-emerald-50 text-emerald-700 border-emerald-100" : "bg-rose-50 text-rose-700 border-rose-100"}`}
                    >
                      {user.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => handleEdit(user)}
                      className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors mr-1"
                    >
                      <HiOutlinePencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(user._id)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    >
                      <HiOutlineTrash className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-semibold text-slate-800 mb-4">
              {editingUser ? "Edit User" : "Create User"}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    First Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.firstName}
                    onChange={(e) =>
                      setForm({ ...form, firstName: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Last Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.lastName}
                    onChange={(e) =>
                      setForm({ ...form, lastName: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  placeholder={
                    editingUser
                      ? "Leave blank to keep current"
                      : "Enter password"
                  }
                  required={!editingUser}
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Department Role
                </label>
                <select
                  value={form.role}
                  onChange={handleRoleChange}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none bg-white"
                >
                  <option value="RECEPTIONIST">Receptionist</option>
                  <option value="KITCHEN">Kitchen</option>
                  <option value="RESTAURANT">Restaurant</option>
                  <option value="BAR">Bar</option>
                  <option value="LAUNDRY">Laundry</option>
                  <option value="MANAGER">Manager</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>

              {form.role === "KITCHEN" && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Specific Kitchen Role{" "}
                    <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={form.kitchenRole || ""}
                    onChange={(e) => {
                      const newKitchenRole = e.target.value;
                      // ==========================================
                      // 4. UPDATE PERMISSIONS WHEN KITCHEN ROLE CHANGES
                      // ==========================================
                      const newPermissions = updatePermissionsBasedOnRole(
                        form.role,
                        newKitchenRole,
                        form.permissions,
                      );
                      setForm({
                        ...form,
                        kitchenRole: newKitchenRole,
                        permissions: newPermissions,
                      });
                    }}
                    required
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none bg-white"
                  >
                    <option value="">Select a Kitchen Role...</option>
                    <option value="kitchen_manager">Kitchen Manager</option>
                    <option value="head_chef">Head Chef</option>
                    <option value="sous_chef">Sous Chef</option>
                    <option value="chef">Chef</option>
                    <option value="cook">Cook</option>
                    <option value="kitchen_assistant">Kitchen Assistant</option>
                    <option value="pastry_chef">Pastry Chef</option>
                    <option value="grill_chef">Grill Chef</option>
                    <option value="kitchen_steward">Kitchen Steward</option>
                    <option value="kitchen_supervisor">
                      Kitchen Supervisor
                    </option>
                  </select>
                </div>
              )}

              {form.role === "BAR" && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Specific Bar Role
                  </label>
                  <select
                    value={form.barRole || ""}
                    onChange={(e) =>
                      setForm({ ...form, barRole: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none bg-white"
                  >
                    <option value="">Select a Bar Role...</option>
                    <option value="bar_manager">Bar Manager</option>
                    <option value="assistant_bar_manager">
                      Assistant Bar Manager
                    </option>
                    <option value="bar_supervisor">Bar Supervisor</option>
                    <option value="head_bartender">Head Bartender</option>
                    <option value="bartender">Bartender</option>
                    <option value="assistant_bartender">
                      Assistant Bartender
                    </option>
                    <option value="bar_waiter">Bar Waiter</option>
                    <option value="bar_cashier">Bar Cashier</option>
                    <option value="bar_steward">Bar Steward</option>
                  </select>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 bg-slate-100 text-slate-700 py-2.5 rounded-lg font-medium hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-primary-600 text-white py-2.5 rounded-lg font-medium hover:bg-primary-700 transition-colors"
                >
                  {editingUser ? "Update User" : "Create User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
