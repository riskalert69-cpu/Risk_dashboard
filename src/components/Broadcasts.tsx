import React, { useState, useEffect } from "react";
import { Send, MessageSquare, Clock, Building2, Trash2 } from "lucide-react";
import supabase from "./supabaseClient";

interface Broadcast {
  id: string;
  firm_name: string;
  account_type_name: string;
  message: string;
  created_at: string;
}

interface Firm {
  id: string;
  name: string;
}

interface AccountType {
  id: string;
  name: string;
  firm_id: string;
}

interface User {
  id: string;
  email: string;
  timezone: string;
}

export default function Broadcasts() {
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([]);
  const [firms, setFirms] = useState<Firm[]>([]);
  const [accountTypes, setAccountTypes] = useState<AccountType[]>([]);
  const [selectedFirm, setSelectedFirm] = useState<string>("");
  const [selectedType, setSelectedType] = useState<string>("");
  const [message, setMessage] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Fetch logged-in user + custom user row
  useEffect(() => {
    const fetchUser = async () => {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData?.user) {
        console.error("Error fetching auth user:", authError);
        return;
      }

      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("auth_id", authData.user.id)
        .single();

      if (error) {
        console.error("Error fetching user row:", error);
      } else {
        setCurrentUser(data);
      }
    };
    fetchUser();
  }, []);

  // Fetch firms
  useEffect(() => {
    const fetchFirms = async () => {
      const { data, error } = await supabase.from("firms").select("*");
      if (error) console.error("Error fetching firms:", error);
      else setFirms(data || []);
    };
    fetchFirms();
  }, []);

  // Fetch broadcasts
  useEffect(() => {
    const fetchBroadcasts = async () => {
      const { data, error } = await supabase
        .from("broadcasts")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) console.error("Error fetching broadcasts:", error);
      else setBroadcasts(data || []);
    };
    fetchBroadcasts();
  }, []);

  // Fetch account types when firm changes
  useEffect(() => {
    if (!selectedFirm) {
      setAccountTypes([]);
      return;
    }
    const fetchAccountTypes = async () => {
      const { data, error } = await supabase
        .from("account_types")
        .select("*")
        .eq("firm_id", selectedFirm);
      if (error) console.error("Error fetching account types:", error);
      else setAccountTypes(data || []);
    };
    fetchAccountTypes();
  }, [selectedFirm]);

  // Submit broadcast
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFirm || !selectedType || !message.trim()) return;

    setIsLoading(true);

    const firm = firms.find((f) => f.id === selectedFirm);
    const accountType = accountTypes.find((t) => t.id === selectedType);

    const { data, error } = await supabase
      .from("broadcasts")
      .insert([
        {
          firm_id: selectedFirm,
          account_type_id: selectedType,
          firm_name: firm?.name || "",
          account_type_name: accountType?.name || "",
          message: message.trim(),
        },
      ])
      .select()
      .single();

    if (error) {
      console.error("Error saving broadcast:", error);
    } else if (data) {
      setBroadcasts([data, ...broadcasts]);
      setSelectedFirm("");
      setSelectedType("");
      setMessage("");
    }

    setIsLoading(false);
  };

  // Delete broadcast
  const confirmDelete = async () => {
    if (!confirmDeleteId) return;
    const { error } = await supabase
      .from("broadcasts")
      .delete()
      .eq("id", confirmDeleteId);
    if (error) {
      console.error("Error deleting broadcast:", error);
    } else {
      setBroadcasts(broadcasts.filter((b) => b.id !== confirmDeleteId));
      setConfirmDeleteId(null);
    }
  };

  // Format time for user
  const formatTime = (date: string) => {
    return new Date(date).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: currentUser?.timezone || "UTC",
    });
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Broadcast Messages
        </h1>
        <p className="text-gray-600">
          Send alerts and updates to your prop trading community
        </p>
      </div>

      {/* Broadcast Form */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Create New Broadcast
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <select
            value={selectedFirm}
            onChange={(e) => setSelectedFirm(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg"
            required
          >
            <option value="">Choose a firm...</option>
            {firms.map((firm) => (
              <option key={firm.id} value={firm.id}>
                {firm.name}
              </option>
            ))}
          </select>

          {selectedFirm && (
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg"
              required
            >
              <option value="">Choose account type...</option>
              {accountTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
          )}

          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Enter your broadcast message..."
            rows={4}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg resize-none"
            required
          />

          <button
            type="submit"
            disabled={isLoading}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition disabled:opacity-50 flex items-center space-x-2"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Sending...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Send Broadcast</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Broadcasts History */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-6">
          Recent Broadcasts
        </h2>

        {broadcasts.length === 0 ? (
          <div className="text-center py-8">
            <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No broadcasts yet
            </h3>
            <p className="text-gray-600">
              Your broadcast messages will appear here
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {broadcasts.map((broadcast) => (
              <div
                key={broadcast.id}
                className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <Building2 className="w-4 h-4 text-blue-600" />
                    <div>
                      <span className="font-medium text-gray-900">
                        {broadcast.firm_name}
                      </span>
                      <span className="text-sm text-gray-500 ml-2">
                        • {broadcast.account_type_name}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="flex items-center space-x-1 text-gray-500 text-sm">
                      <Clock className="w-4 h-4" />
                      <span>{formatTime(broadcast.created_at)}</span>
                    </div>
                    <button
                      onClick={() => setConfirmDeleteId(broadcast.id)}
                      className="text-red-500 hover:text-red-700"
                      title="Delete Broadcast"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                <p className="text-gray-700 leading-relaxed">
                  {broadcast.message}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
          <div className="bg-white rounded-lg p-6 shadow-lg max-w-sm w-full">
            <h3 className="text-lg font-semibold mb-4">
              Confirm Delete
            </h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this broadcast?
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
