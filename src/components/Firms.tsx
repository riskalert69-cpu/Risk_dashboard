import { useState, useEffect } from "react";
import { supabase } from "./supabaseClient"; // make sure this exists
import { Plus, Building2, Trash2, Edit3 } from "lucide-react";

interface AccountType {
  id: string;
  name: string;
  firm_id: string;
}

interface Firm {
  id: string;
  name: string;
  tradeBefore: number;
  tradeAfter: number;
  accountTypes: AccountType[];
}

function Firms() {
  const [firms, setFirms] = useState<Firm[]>([]);
  const [loading, setLoading] = useState(true);

  const [newFirmName, setNewFirmName] = useState("");
  const [newTradeBefore, setNewTradeBefore] = useState(5);
  const [newTradeAfter, setNewTradeAfter] = useState(5);
  const [showAddFirm, setShowAddFirm] = useState(false);

  const [newAccountType, setNewAccountType] = useState("");
  const [selectedFirmId, setSelectedFirmId] = useState<string | null>(null);

  const [editingFirm, setEditingFirm] = useState<string | null>(null);
  const [editTradeBefore, setEditTradeBefore] = useState(0);
  const [editTradeAfter, setEditTradeAfter] = useState(0);

  // 🔹 Fetch firms + account types from Supabase
  const fetchFirms = async () => {
    setLoading(true);
    const { data: firmsData, error: firmsError } = await supabase
      .from("firms")
      .select("id, name, trade_before, trade_after");

    if (firmsError) {
      console.error("Error fetching firms:", firmsError.message);
      setLoading(false);
      return;
    }

    const { data: accountTypesData, error: accountTypesError } = await supabase
      .from("account_types")
      .select("id, name, firm_id");

    if (accountTypesError) {
      console.error("Error fetching account types:", accountTypesError.message);
      setLoading(false);
      return;
    }

    const formatted = (firmsData || []).map((firm) => ({
      id: firm.id,
      name: firm.name,
      tradeBefore: firm.trade_before,
      tradeAfter: firm.trade_after,
      accountTypes: (accountTypesData || []).filter(
        (at) => at.firm_id === firm.id
      ),
    }));

    setFirms(formatted);
    setLoading(false);
  };

  useEffect(() => {
    fetchFirms();
  }, []);

  // 🔹 Add firm
  const addFirm = async () => {
    if (!newFirmName.trim()) return;

    const { error } = await supabase.from("firms").insert([
      {
        name: newFirmName.trim(),
        trade_before: newTradeBefore,
        trade_after: newTradeAfter,
      },
    ]);

    if (error) {
      console.error("Error adding firm:", error.message);
      return;
    }

    await fetchFirms();
    setNewFirmName("");
    setNewTradeBefore(5);
    setNewTradeAfter(5);
    setShowAddFirm(false);
  };

  // 🔹 Delete firm
  const deleteFirm = async (firmId: string) => {
    await supabase.from("firms").delete().eq("id", firmId);
    await fetchFirms();
  };

  // 🔹 Add account type
  const addAccountType = async (firmId: string) => {
    if (!newAccountType.trim()) return;

    const { error } = await supabase.from("account_types").insert([
      { name: newAccountType.trim(), firm_id: firmId },
    ]);

    if (error) {
      console.error("Error adding account type:", error.message);
      return;
    }

    await fetchFirms();
    setNewAccountType("");
    setSelectedFirmId(null);
  };

  // 🔹 Remove account type
  const removeAccountType = async (accountTypeId: string) => {
    await supabase.from("account_types").delete().eq("id", accountTypeId);
    await fetchFirms();
  };

  // 🔹 Update trading window
  const updateTradingWindow = async (firmId: string) => {
    const { error } = await supabase
      .from("firms")
      .update({
        trade_before: editTradeBefore,
        trade_after: editTradeAfter,
      })
      .eq("id", firmId);

    if (error) {
      console.error("Error updating trading window:", error.message);
      return;
    }

    await fetchFirms();
    setEditingFirm(null);
  };

  const startEditingTradingWindow = (firm: Firm) => {
    setEditingFirm(firm.id);
    setEditTradeBefore(firm.tradeBefore);
    setEditTradeAfter(firm.tradeAfter);
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Prop Firms Management
          </h1>
          <p className="text-gray-600 mt-1">
            Manage your prop trading firms and account types
          </p>
        </div>
        <button
          onClick={() => setShowAddFirm(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition duration-200 flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add Firm</span>
        </button>
      </div>

      {/* Add Firm Modal */}
      {showAddFirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-lg mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Add New Firm
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Firm Name
                </label>
                <input
                  type="text"
                  value={newFirmName}
                  onChange={(e) => setNewFirmName(e.target.value)}
                  placeholder="Enter firm name"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Trade Before (minutes)
                  </label>
                  <input
                    type="number"
                    value={newTradeBefore}
                    onChange={(e) => setNewTradeBefore(Number(e.target.value))}
                    min="0"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Trade After (minutes)
                  </label>
                  <input
                    type="number"
                    value={newTradeAfter}
                    onChange={(e) => setNewTradeAfter(Number(e.target.value))}
                    min="0"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={addFirm}
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition duration-200 mt-6"
              >
                Add Firm
              </button>
              <button
                onClick={() => {
                  setShowAddFirm(false);
                  setNewFirmName("");
                  setNewTradeBefore(5);
                  setNewTradeAfter(5);
                }}
                className="flex-1 bg-gray-200 text-gray-800 py-2 px-4 rounded-lg hover:bg-gray-300 transition duration-200 mt-6"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Firms List */}
      {loading ? (
        <p className="text-center text-gray-600">Loading firms...</p>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {firms.map((firm) => (
            <div
              key={firm.id}
              className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition duration-200"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-blue-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {firm.name}
                  </h3>
                </div>
                <button
                  onClick={() => deleteFirm(firm.id)}
                  className="p-1 text-gray-400 hover:text-red-500 transition duration-200"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Trading Window Section */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">
                    Trading Window
                  </span>
                  <button
                    onClick={() => startEditingTradingWindow(firm)}
                    className="p-1 text-gray-400 hover:text-blue-500 transition duration-200"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                </div>

                {editingFirm === firm.id ? (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <div className="grid grid-cols-2 gap-2 mb-3">
                      <div>
                        <label className="block text-xs text-blue-700 mb-1">
                          Before (min)
                        </label>
                        <input
                          type="number"
                          value={editTradeBefore}
                          onChange={(e) =>
                            setEditTradeBefore(Number(e.target.value))
                          }
                          min="0"
                          className="w-full px-2 py-1 text-xs border border-blue-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-blue-700 mb-1">
                          After (min)
                        </label>
                        <input
                          type="number"
                          value={editTradeAfter}
                          onChange={(e) =>
                            setEditTradeAfter(Number(e.target.value))
                          }
                          min="0"
                          className="w-full px-2 py-1 text-xs border border-blue-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => updateTradingWindow(firm.id)}
                        className="flex-1 bg-blue-600 text-white py-1 px-2 rounded text-xs hover:bg-blue-700 transition duration-200"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingFirm(null)}
                        className="flex-1 bg-gray-200 text-gray-700 py-1 px-2 rounded text-xs hover:bg-gray-300 transition duration-200"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <div className="text-xs text-blue-700 space-y-1">
                      <div>Trade before: {firm.tradeBefore} minutes</div>
                      <div>Trade after: {firm.tradeAfter} minutes</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Account Types Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">
                    Account Types
                  </span>
                  <button
                    onClick={() =>
                      setSelectedFirmId(
                        selectedFirmId === firm.id ? null : firm.id
                      )
                    }
                    className="text-blue-600 hover:text-blue-700 text-sm font-medium transition duration-200"
                  >
                    <Plus className="w-4 h-4 inline mr-1" />
                    Add Type
                  </button>
                </div>

                {selectedFirmId === firm.id && (
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      value={newAccountType}
                      onChange={(e) => setNewAccountType(e.target.value)}
                      placeholder="Account type name"
                      className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500 focus:border-transparent"
                      autoFocus
                    />
                    <button
                      onClick={() => addAccountType(firm.id)}
                      className="bg-blue-600 text-white px-3 py-2 rounded-md hover:bg-blue-700 transition duration-200"
                    >
                      Add
                    </button>
                  </div>
                )}

                <div className="space-y-2">
                  {firm.accountTypes.map((accountType) => (
                    <div
                      key={accountType.id}
                      className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg"
                    >
                      <span className="text-sm text-gray-700">
                        {accountType.name}
                      </span>
                      <button
                        onClick={() => removeAccountType(accountType.id)}
                        className="text-gray-400 hover:text-red-500 transition duration-200"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  {firm.accountTypes.length === 0 && (
                    <p className="text-sm text-gray-500 italic">
                      No account types yet
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && firms.length === 0 && (
        <div className="text-center py-12">
          <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No firms yet
          </h3>
          <p className="text-gray-600 mb-4">
            Get started by adding your first prop trading firm
          </p>
          <button
            onClick={() => setShowAddFirm(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition duration-200"
          >
            Add Your First Firm
          </button>
        </div>
      )}
    </div>
  );
}

export default Firms;
