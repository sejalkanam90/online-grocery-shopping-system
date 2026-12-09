// src/CustomerComponent/AIBudgetPlannerCard.jsx

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, ArrowRight, TrendingUp } from 'lucide-react';

const AIBudgetPlannerCard = () => {
    const navigate = useNavigate();
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    // 🔍 Debug - Check console for user role
    console.log('🔍 AIBudgetPlannerCard - User Role:', user.role);

    // ✅ Case-INSENSITIVE check (FIXED!)
    if (user.role && user.role.toUpperCase() !== 'CUSTOMER') {
        console.log('❌ Not a customer - hiding card');
        return null;
    }

    console.log('✅ Customer detected - showing card');

    return (
        <section className="py-20 bg-gradient-to-br from-emerald-50 via-white to-teal-50">
            <div className="container mx-auto px-4">
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    viewport={{ once: true }}
                    className="max-w-4xl mx-auto"
                >
                    <div className="relative overflow-hidden bg-white/70 backdrop-blur-xl rounded-3xl shadow-2xl p-8 md:p-12 border border-white/50">
                        {/* Background Glow */}
                        <div className="absolute -top-20 -right-20 w-64 h-64 bg-emerald-300/20 rounded-full blur-3xl"></div>
                        <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-teal-300/20 rounded-full blur-3xl"></div>

                        <div className="relative z-10">
                            <div className="flex items-center gap-4 mb-6">
                                <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl flex items-center justify-center shadow-lg flex-shrink-0">
                                    <Sparkles className="w-8 h-8 text-white" />
                                </div>
                                <div>
                                    <span className="text-2xl md:text-3xl font-bold text-slate-800">
                                        AI Smart Shopping
                                    </span>
                                    <p className="text-sm text-slate-500">Budget Planner</p>
                                </div>
                            </div>

                            <p className="text-slate-600 mb-6 leading-relaxed max-w-2xl">
                                Enter your grocery budget and family size. Our AI will generate a personalized
                                shopping list with the best products for your needs.
                            </p>

                            <div className="flex flex-wrap items-center gap-4">
                                <button
                                    onClick={() => navigate('/ai-budget-planner')}
                                    className="px-8 py-3.5 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-bold rounded-xl hover:shadow-xl transition hover:-translate-y-0.5 flex items-center gap-2 group"
                                >
                                    Try AI Budget Planner
                                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                                </button>

                                <div className="flex items-center gap-4 text-sm text-slate-500">
                                    <span className="flex items-center gap-1">
                                        <TrendingUp className="w-4 h-4 text-emerald-500" />
                                        Smart Recommendations
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </div>
        </section>
    );
};

export default AIBudgetPlannerCard;