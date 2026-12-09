// src/components/AIBudgetPlanner.jsx
import React, { useState } from 'react';
import { generateBudgetPlan } from '../services/aiService';
import toast from 'react-hot-toast';

const AIBudgetPlanner = () => {
    const [budget, setBudget] = useState('');
    const [familySize, setFamilySize] = useState('');
    const [loading, setLoading] = useState(false);
    const [plan, setPlan] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!budget || parseFloat(budget) <= 0) {
            toast.error('Please enter a valid budget');
            return;
        }
        if (!familySize || parseInt(familySize) < 1) {
            toast.error('Please enter a valid family size');
            return;
        }

        setLoading(true);
        try {
            // ✅ dietPreference removed – now only budget & familySize
            const result = await generateBudgetPlan(parseFloat(budget), parseInt(familySize));
            if (result.success) {
                setPlan(result);
                toast.success('AI plan generated successfully!');
            } else {
                toast.error(result.message || 'Failed to generate plan');
                setPlan(null);
            }
        } catch (error) {
            console.error('Error generating plan:', error);
            toast.error(error.message || 'Something went wrong');
            setPlan(null);
        } finally {
            setLoading(false);
        }
    };

    const handleReset = () => {
        setPlan(null);
        setBudget('');
        setFamilySize('');
    };

    return (
        <div className="max-w-4xl mx-auto p-6 bg-white rounded-2xl shadow-lg border border-slate-100">
            <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                🧠 AI Budget Planner
            </h2>

            <form onSubmit={handleSubmit} className="space-y-5">
                {/* ✅ Grid now has 2 columns (Budget + Family Size) */}
                <div className="grid md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                            💰 Budget (₹)
                        </label>
                        <input
                            type="number"
                            min="1"
                            step="0.01"
                            value={budget}
                            onChange={(e) => setBudget(e.target.value)}
                            className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
                            placeholder="e.g. 500"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                            👨‍👩‍👧‍👦 Family Size
                        </label>
                        <input
                            type="number"
                            min="1"
                            value={familySize}
                            onChange={(e) => setFamilySize(e.target.value)}
                            className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition"
                            placeholder="e.g. 3"
                            required
                        />
                    </div>
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                    <button
                        type="submit"
                        disabled={loading}
                        className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition shadow-sm disabled:opacity-70 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                        {loading ? (
                            <>
                                <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                                Generating...
                            </>
                        ) : (
                            '🚀 Generate Plan'
                        )}
                    </button>

                    {plan && (
                        <button
                            type="button"
                            onClick={handleReset}
                            className="px-6 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-xl transition"
                        >
                            🔄 New Plan
                        </button>
                    )}
                </div>
            </form>

            {/* Plan Result */}
            {plan && plan.success && (
                <div className="mt-8 pt-6 border-t border-slate-200">
                    <h3 className="text-xl font-bold text-slate-800 mb-3">
                        🛒 Your Shopping Plan
                    </h3>
                    <p className="text-slate-600 mb-4 text-sm">{plan.summary}</p>

                    <div className="overflow-x-auto bg-slate-50 rounded-xl border border-slate-200">
                        <table className="w-full text-sm">
                            <thead className="bg-emerald-600 text-white">
                                <tr>
                                    <th className="px-4 py-3 text-left font-semibold">Product</th>
                                    <th className="px-4 py-3 text-left font-semibold">Quantity</th>
                                    <th className="px-4 py-3 text-left font-semibold">Price (₹)</th>
                                    <th className="px-4 py-3 text-left font-semibold">Reason</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                                {plan.items?.map((item, idx) => (
                                    <tr key={idx} className="hover:bg-white transition">
                                        <td className="px-4 py-3 font-medium text-slate-800">
                                            {item.name}
                                        </td>
                                        <td className="px-4 py-3 text-slate-600">
                                            {item.quantity || '—'}
                                        </td>
                                        <td className="px-4 py-3 font-bold text-emerald-600">
                                            ₹{item.price.toFixed(2)}
                                        </td>
                                        <td className="px-4 py-3 text-slate-500 text-xs">
                                            {item.reason || '—'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot className="bg-slate-100 font-semibold">
                                <tr>
                                    <td colSpan="2" className="px-4 py-3 text-right text-slate-700">
                                        Total Estimated Cost:
                                    </td>
                                    <td className="px-4 py-3 text-emerald-700 font-bold">
                                        ₹{plan.totalEstimatedCost?.toFixed(2)}
                                    </td>
                                    <td />
                                </tr>
                            </tfoot>
                        </table>
                    </div>

                    {plan.message && (
                        <p className="mt-3 text-sm text-slate-500 italic">{plan.message}</p>
                    )}
                </div>
            )}

            {plan && !plan.success && (
                <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
                    ⚠️ {plan.message}
                </div>
            )}
        </div>
    );
};

export default AIBudgetPlanner;