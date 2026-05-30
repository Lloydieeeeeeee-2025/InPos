"use client";
import React, { useState, useEffect, useMemo } from "react";
import dynamic from "next/dynamic";
import { ApexOptions } from "apexcharts";

const Chart = dynamic(() => import("react-apexcharts"), { ssr: false });

interface ChartData {
    categories: string[];
    series: { name: string; data: number[] }[];
}

interface Product {
    product: string;
    revenue: number;
    quantity: number;
    transactions: number;
}

interface Stats {
    avgSalePerHour: number;
    avgTransactionsPerHour: number;
    currentRevenue: number;
    lastMonthRevenue: number;
}

interface DashboardData {
    chart: ChartData;
    topProducts: Product[];
    stats: Stats;
}

export default function Dashboard() {
    const [selectedMonth, setSelectedMonth] = useState<string>("All");
    const [selectedYear, setSelectedYear] = useState<string>(new Date().getFullYear().toString());
    const [sortBy, setSortBy] = useState<string>("top");
    const [isMonthOpen, setIsMonthOpen] = useState<boolean>(false);
    const [isYearOpen, setIsYearOpen] = useState<boolean>(false);
    const [isSortOpen, setIsSortOpen] = useState<boolean>(false);
    const [data, setData] = useState<DashboardData | null>(null);
    const [isFetching, setIsFetching] = useState<boolean>(false); 

    const months = ["All", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const years = ["2024", "2025", "2026", "2027", "2028"];
    const sortOptions = ["top", "revenue", "quantity", "transactions"];

    useEffect(() => {
        const fetchData = async () => {
            setIsFetching(true);
            try {
                const params = new URLSearchParams({
                    month: selectedMonth,
                    year: selectedYear,
                });

                const res = await fetch(`/api/dashboard?${params.toString()}`);
                if (!res.ok) throw new Error("Failed to fetch");

                const result: DashboardData = await res.json();
                setData(result);
            } catch (error) {
                console.error(error);
            } finally {
                setIsFetching(false);
            }
        };

        fetchData();
    }, [selectedMonth, selectedYear]);

    const sortedProducts = useMemo(() => {
        if (!data?.topProducts) return [];
        const products = [...data.topProducts];

        switch (sortBy) {
            case "revenue":
            case "top":
                return products.sort((a, b) => b.revenue - a.revenue);
            case "quantity":
                return products.sort((a, b) => b.quantity - a.quantity);
            case "transactions":
                return products.sort((a, b) => b.transactions - a.transactions);
            default:
                return products;
        }
    }, [data?.topProducts, sortBy]);

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(val);
    };
    const chartConfig: ApexOptions = useMemo(() => ({
        series: data?.chart.series || [
            { name: "Revenue", data: [] },
            { name: "Total Transactions", data: [] }
        ],
        chart: {
            type: "bar",
            height: 240,
            toolbar: { show: false },
            animations: {
                enabled: true,
                easing: 'easeinout',
                speed: 800,
                animateGradually: {
                    enabled: true,
                    delay: 150
                },
                dynamicAnimation: {
                    enabled: true,
                    speed: 350
                }
            }
        },
        dataLabels: { enabled: false },
        colors: ["#020617", "#3b82f6"],
        plotOptions: { bar: { columnWidth: "40%", borderRadius: 2 } },
        xaxis: {
            categories: data?.chart.categories || [],
            labels: { style: { colors: "#616161", fontSize: "12px" } },
        },
        yaxis: { labels: { style: { colors: "#616161", fontSize: "12px" } } },
        grid: { borderColor: "#dddddd", strokeDashArray: 5 },
        tooltip: { theme: "dark" },
        legend: { show: true, position: "top", horizontalAlign: "right" },
    }), [data]);

    return (
        <>
            <div className="relative flex flex-col rounded-xl bg-white border border-slate-300 bg-clip-border text-slate-600">
                <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-slate-300">
                    <div className="flex items-center gap-4 p-4 md:p-6">
                        <div>
                            <h6 className="text-lg md:text-xl font-bold text-slate-900">Sales Performance</h6>
                            <p className="text-sm text-slate-600 mt-1">Visualize your data using ApexCharts.</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 p-4 md:p-6">
                        <div className="relative">
                            <button onClick={() => { setIsMonthOpen(!isMonthOpen); setIsYearOpen(false); }} className="flex items-center gap-2 rounded-lg border border-slate-300 bg-transparent px-4 py-2 text-sm text-slate-600 hover:text-slate-900 focus:outline-none">
                                {selectedMonth}
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`h-4 w-4 transition-transform ${isMonthOpen ? "rotate-180" : ""}`}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                                </svg>
                            </button>
                            {isMonthOpen && (
                                <div className="absolute right-0 z-10 mt-2 w-40 rounded-lg border border-slate-300 bg-white py-1 shadow-lg">
                                    {months.map((month) => (
                                        <button key={month} onClick={() => { setSelectedMonth(month); setIsMonthOpen(false); }} className={`w-full px-4 py-2 text-left text-sm transition-colors ${selectedMonth === month ? "text-slate-900 bg-slate-100 border-r-4 border-slate-800" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 hover:border-r-4 border-transparent"}`}>
                                            {month}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="relative">
                            <button onClick={() => { setIsYearOpen(!isYearOpen); setIsMonthOpen(false); }} className="flex items-center gap-2 rounded-lg border border-slate-300 bg-transparent px-4 py-2 text-sm text-slate-600 hover:text-slate-900 focus:outline-none">
                                {selectedYear}
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`h-4 w-4 transition-transform ${isYearOpen ? "rotate-180" : ""}`}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                                </svg>
                            </button>
                            {isYearOpen && (
                                <div className="absolute right-0 z-10 mt-2 w-40 rounded-lg border border-slate-300 bg-white py-1 shadow-lg">
                                    {years.map((year) => (
                                        <button key={year} onClick={() => { setSelectedYear(year); setIsYearOpen(false); }} className={`w-full px-4 py-2 text-left text-sm transition-colors ${selectedYear === year ? "text-slate-900 bg-slate-100 border-r-4 border-slate-800" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 hover:border-r-4 border-transparent"}`}>
                                            {year}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        <span className="text-xs md:text-sm font-medium px-3 py-1 bg-slate-100 rounded-full text-slate-600">
                            Revenue of {selectedMonth} {selectedYear}: {formatCurrency(data?.stats.currentRevenue || 0)}
                        </span>
                    </div>
                </div>

                <div className="pt-6 px-2 pb-4">
                    <Chart options={chartConfig} series={chartConfig.series} type="bar" height={240} />
                </div>
            </div>

            <div className="relative flex flex-col lg:flex-row gap-4 md:gap-8 mt-4 md:mt-8">
                <section className="relative flex flex-col rounded-xl border border-slate-300 bg-white bg-clip-border text-slate-600 w-full lg:w-1/2">
                    <div className="relative p-4 md:p-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-slate-300">
                        <div>
                            <h2 className="text-lg md:text-xl font-bold text-slate-900">Top Products</h2>
                            <p className="text-sm text-slate-600 mt-1">Most purchased products.</p>
                        </div>

                        <div className="relative">
                            <button onClick={() => { setIsSortOpen(!isSortOpen); setIsMonthOpen(false); }} className="flex items-center gap-2 rounded-lg border border-slate-300 bg-transparent px-4 py-2 text-sm text-slate-600 hover:text-slate-900 focus:outline-none capitalize">
                                {sortBy}
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`h-4 w-4 transition-transform ${isSortOpen ? "rotate-180" : ""}`}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                                </svg>
                            </button>
                            {isSortOpen && (
                                <div className="absolute right-0 z-11 mt-2 w-40 rounded-lg border border-slate-300 bg-white py-1 shadow-lg">
                                    {sortOptions.map((option) => (
                                        <button key={option} onClick={() => { setSortBy(option); setIsSortOpen(false); }} className={`w-full px-4 py-2 text-left text-sm transition-colors capitalize ${sortBy === option ? "text-slate-900 bg-slate-100 border-r-4 border-slate-800" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 hover:border-r-4 border-transparent"}`}>
                                            {option}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="pb-4 overflow-x-auto">
                        <div className="max-h-[calc(100vh-260px)] overflow-y-auto">
                            <table className="min-w-full leading-normal">
                                <thead>
                                    <tr>
                                        <th className="px-5 py-3 border-b border-slate-200 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10">No.</th>
                                        <th className="px-5 py-3 border-b border-slate-200 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10">Product</th>
                                        <th className="px-5 py-3 border-b border-slate-200 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10">Revenue</th>
                                        <th className="px-5 py-3 border-b border-slate-200 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10">Quantity</th>
                                        <th className="px-5 py-3 border-b border-slate-200 bg-slate-100 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider sticky top-0 z-10">Transactions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {sortedProducts.map((prod, index) => (
                                        <tr key={index} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-5 py-5 border-b border-slate-200 bg-white text-sm"> <p className="text-slate-900 whitespace-nowrap font-medium">{index + 1}</p> </td>
                                            <td className="px-5 py-5 border-b border-slate-200 bg-white text-sm"> <p className="text-slate-900 whitespace-nowrap font-medium">{prod.product}</p> </td>
                                            <td className="px-5 py-5 border-b border-slate-200 bg-white text-sm"> <p className="text-slate-700 whitespace-nowrap">{formatCurrency(prod.revenue)}</p> </td>
                                            <td className="px-5 py-5 border-b border-slate-200 bg-white text-sm"> <p className="text-slate-700 whitespace-nowrap">{prod.quantity}</p> </td>
                                            <td className="px-5 py-5 border-b border-slate-200 bg-white text-sm"> <p className="text-slate-700 whitespace-nowrap">{prod.transactions}</p> </td>
                                        </tr>
                                    ))}
                                    {sortedProducts.length === 0 && (
                                        <tr>
                                            <td colSpan={5} className="px-5 py-5 text-center text-slate-500">No products found for this period.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="px-5 py-4 bg-white border-t border-slate-200 flex flex-col xs:flex-row items-center justify-between gap-4">
                        <span className="text-xs xs:text-sm text-slate-500">Showing <span className="font-medium text-slate-900">{sortedProducts.length}</span> Entries</span>
                        <div className="inline-flex rounded-md">
                            <button className="px-4 py-2 border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-l-md transition-colors focus:outline-none">Prev</button>
                            <button className="px-4 py-2 border-t border-b border-r border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-r-md transition-colors focus:outline-none">Next</button>
                        </div>
                    </div>
                </section>

                <section className="relative flex flex-col rounded-xl border border-slate-300 bg-white bg-clip-border text-slate-600 w-full lg:w-1/2">
                    <div className="relative p-4 md:p-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-slate-300">
                        <div>
                            <h2 className="text-lg md:text-xl font-bold text-slate-900">Average Order Value</h2>
                            <p className="text-sm text-slate-600 mt-1">Average.</p>
                        </div>
                    </div>
                    <div className="pb-4 overflow-x-auto">
                        <div className="max-h-[calc(100vh-260px)] overflow-y-auto">
                            <table className="min-w-full leading-normal">
                                <tbody>
                                    <tr className="hover:bg-slate-50 transition-colors">
                                        <td className="px-5 py-5 border-b border-slate-200 bg-white text-sm">
                                            <p className="text-slate-900 whitespace-nowrap font-medium">
                                                The average sale per hour is {formatCurrency(data?.stats.avgSalePerHour || 0)}
                                            </p>
                                        </td>
                                    </tr>
                                    <tr className="hover:bg-slate-50 transition-colors">
                                        <td className="px-5 py-5 border-b border-slate-200 bg-white text-sm">
                                            <p className="text-slate-900 whitespace-nowrap font-medium">
                                                The average transaction is {data?.stats.avgTransactionsPerHour.toFixed(2) || 0} per hour.
                                            </p>
                                        </td>
                                    </tr>
                                    <tr className="hover:bg-slate-50 transition-colors">
                                        <td className="px-5 py-5 border-b border-slate-200 bg-white text-sm">
                                            <p className="text-slate-900 whitespace-nowrap font-medium">
                                                The total revenue is {formatCurrency(data?.stats.currentRevenue || 0)} compare last month {formatCurrency(data?.stats.lastMonthRevenue || 0)}.
                                            </p>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>
            </div>
        </>
    );
};