import React, { useState, useCallback } from 'react';
import { 
  Sun, 
  MapPin, 
  Settings2, 
  Calculator, 
  Download, 
  Loader2, 
  RotateCw,
  Info,
  Zap
} from 'lucide-react';
import * as XLSX from 'xlsx';
import MapPicker from './components/MapPicker';
import { MonthlyProductionChart, YearlyDistributionChart } from './components/SimulationCharts';
import { runSolarSimulation } from './services/geminiService';
import { Coordinates, PvType, SimulationParams, SimulationResult } from './types';

// Default Location: Monas, Jakarta
const DEFAULT_COORDS: Coordinates = { lat: -6.1754, lng: 106.8272 };

const App: React.FC = () => {
  // Input State
  const [params, setParams] = useState<SimulationParams>({
    location: DEFAULT_COORDS,
    pvType: PvType.MONOCRYSTALLINE,
    systemCapacity: 5, // kWp
    systemLosses: 14, // %
    tilt: 10,
    azimuth: 0, // North
    isOptimized: true,
  });

  // App State
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Handlers
  const handleLocationChange = (newCoords: Coordinates) => {
    setParams(prev => ({ ...prev, location: newCoords }));
  };

  const handleRunSimulation = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await runSolarSimulation(params);
      setResult(data);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  }, [params]);

  const handleDownloadExcel = () => {
    if (!result) return;

    const wb = XLSX.utils.book_new();
    
    // Sheet 1: Summary
    const summaryData = [
      ["Parameter", "Value"],
      ["Latitude", params.location.lat],
      ["Longitude", params.location.lng],
      ["System Size (kWp)", params.systemCapacity],
      ["PV Type", params.pvType],
      ["System Losses (%)", params.systemLosses],
      ["Calculated Horizon Factor", result.calculatedHorizonFactor],
      ["Yearly Mean Production (kWh)", result.yearlyMean],
      ["Yearly Std Deviation (kWh)", result.yearlyStdDev],
      ["Specific Yield (kWh/kWp)", (result.yearlyMean / params.systemCapacity).toFixed(2)],
      ["Orientation Mode", params.isOptimized ? "Auto-Optimized" : "Manual"],
      ["Tilt", params.isOptimized ? result.optimalTilt : params.tilt],
      ["Azimuth", params.isOptimized ? result.optimalAzimuth : params.azimuth]
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, "Summary");

    // Sheet 2: Monthly Data
    const wsMonthly = XLSX.utils.json_to_sheet(result.monthlyProduction);
    XLSX.utils.book_append_sheet(wb, wsMonthly, "Monthly Production");

    XLSX.writeFile(wb, "SuryaCalc_Simulation_Result.xlsx");
  };

  const getUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          handleLocationChange({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (err) => {
          alert("Could not get your location. Please select manually on the map.");
        }
      );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-orange-500 p-2 rounded-lg text-white">
              <Sun size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-orange-600 to-amber-500">
                Simulasi PLTS - PT Sarana Multi Infrastruktur (Persero)
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block">A Solar PV Potential Predictor by Dwi Nugroho</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <button 
              onClick={() => window.open('https://ai.google.dev', '_blank')}
              className="text-xs font-medium text-slate-400 hover:text-slate-600"
            >
              Powered by Gemini
            </button>
          </div>
        </div>
      </header>

      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Inputs */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Location Card */}
            <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="flex items-center font-semibold text-slate-800">
                  <MapPin className="w-5 h-5 mr-2 text-blue-500" />
                  Location
                </h2>
                <button 
                  onClick={getUserLocation}
                  className="text-xs text-blue-600 hover:text-blue-700 font-medium hover:underline"
                >
                  Use My GPS
                </button>
              </div>
              
              <MapPicker location={params.location} onLocationChange={handleLocationChange} />
              
              <div className="grid grid-cols-2 gap-3 mt-4">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Latitude</label>
                  <input 
                    type="number" 
                    value={isNaN(params.location.lat) ? '' : params.location.lat}
                    onChange={(e) => handleLocationChange({ ...params.location, lat: parseFloat(e.target.value) })}
                    className="w-full text-sm p-2 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                    step="0.0001"
                    placeholder="Latitude"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Longitude</label>
                  <input 
                    type="number" 
                    value={isNaN(params.location.lng) ? '' : params.location.lng}
                    onChange={(e) => handleLocationChange({ ...params.location, lng: parseFloat(e.target.value) })}
                    className="w-full text-sm p-2 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                    step="0.0001"
                    placeholder="Longitude"
                  />
                </div>
              </div>
            </section>

            {/* System Config Card */}
            <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
              <div className="flex items-center mb-4">
                <Settings2 className="w-5 h-5 mr-2 text-blue-500" />
                <h2 className="font-semibold text-slate-800">System Configuration</h2>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">PV Technology</label>
                  <select 
                    value={params.pvType}
                    onChange={(e) => setParams({ ...params, pvType: e.target.value as PvType })}
                    className="w-full p-2 border border-slate-300 rounded text-sm bg-white focus:ring-2 focus:ring-blue-500"
                  >
                    {Object.values(PvType).map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    System Capacity (kWp)
                  </label>
                  <div className="relative">
                    <input 
                      type="number" 
                      min="0.1" 
                      step="0.1"
                      value={isNaN(params.systemCapacity) ? '' : params.systemCapacity}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setParams({ ...params, systemCapacity: val });
                      }}
                      className="w-full p-2 pl-9 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                      placeholder="e.g. 5.0"
                    />
                    <Zap className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  </div>
                  <p className="text-xs text-slate-400 mt-1">Total DC power rating of panels</p>
                </div>

                <div>
                  <div className="flex justify-between">
                    <label className="block text-sm font-medium text-slate-700 mb-1">System Losses</label>
                    <span className="text-sm text-slate-500">{params.systemLosses}%</span>
                  </div>
                  <input 
                    type="range" 
                    min="0" 
                    max="50" 
                    value={params.systemLosses}
                    onChange={(e) => setParams({ ...params, systemLosses: parseFloat(e.target.value) })}
                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                  />
                </div>
              </div>
            </section>

            {/* Orientation Card */}
            <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="flex items-center font-semibold text-slate-800">
                  <RotateCw className="w-5 h-5 mr-2 text-blue-500" />
                  Orientation
                </h2>
                <div className="flex items-center">
                  <input 
                    id="optimize" 
                    type="checkbox" 
                    checked={params.isOptimized}
                    onChange={(e) => setParams({ ...params, isOptimized: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                  />
                  <label htmlFor="optimize" className="ml-2 text-sm text-slate-700">Auto-Optimize</label>
                </div>
              </div>

              {!params.isOptimized && (
                <div className="grid grid-cols-2 gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Tilt (°)</label>
                    <input 
                      type="number" 
                      value={isNaN(params.tilt) ? '' : params.tilt}
                      onChange={(e) => setParams({ ...params, tilt: parseFloat(e.target.value) })}
                      className="w-full text-sm p-2 border border-slate-300 rounded bg-white" 
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Azimuth (°)</label>
                    <input 
                      type="number" 
                      value={isNaN(params.azimuth) ? '' : params.azimuth}
                      onChange={(e) => setParams({ ...params, azimuth: parseFloat(e.target.value) })}
                      className="w-full text-sm p-2 border border-slate-300 rounded bg-white" 
                      placeholder="0 = N"
                    />
                  </div>
                </div>
              )}
            </section>

            <button
              onClick={handleRunSimulation}
              disabled={isLoading || !params.systemCapacity}
              className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all flex items-center justify-center disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Simulating Physics...
                </>
              ) : (
                <>
                  <Calculator className="w-5 h-5 mr-2" />
                  Calculate Potential
                </>
              )}
            </button>
            
            {error && (
              <div className="p-3 bg-red-50 text-red-700 text-sm rounded border border-red-200">
                {error}
              </div>
            )}
          </div>

          {/* Right Column: Results */}
          <div className="lg:col-span-8 space-y-6">
            {!result ? (
              <div className="h-full min-h-[400px] flex flex-col items-center justify-center bg-white rounded-xl border border-dashed border-slate-300 text-slate-400">
                <Sun className="w-16 h-16 mb-4 text-slate-200" />
                <p className="text-lg font-medium">Ready to Simulate</p>
                <p className="text-sm">Enter location and parameters to view solar potential.</p>
              </div>
            ) : (
              <>
                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-sm text-slate-500 mb-1">Yearly Production</p>
                    <div className="flex items-baseline">
                      <span className="text-2xl font-bold text-slate-800">{result.yearlyMean.toLocaleString()}</span>
                      <span className="text-sm text-slate-500 ml-1">kWh</span>
                    </div>
                    <div className="text-xs text-green-600 flex items-center mt-1">
                      ± {result.yearlyStdDev.toFixed(0)} kWh (Std Dev)
                    </div>
                  </div>
                  
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-sm text-slate-500 mb-1">Specific Yield</p>
                    <div className="flex items-baseline">
                      <span className="text-2xl font-bold text-slate-800">
                        {(result.yearlyMean / params.systemCapacity).toFixed(0)}
                      </span>
                      <span className="text-sm text-slate-500 ml-1">kWh/kWp</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                      Efficiency metric
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <p className="text-sm text-slate-500 mb-1">Configuration</p>
                    <div className="flex flex-col text-sm font-medium text-slate-700">
                      <span>{params.pvType}</span>
                      <span>Tilt: {params.isOptimized ? (result.optimalTilt ?? "Auto") : params.tilt}°</span>
                      <span>Azimuth: {params.isOptimized ? (result.optimalAzimuth ?? "Auto") : params.azimuth}°</span>
                    </div>
                  </div>
                </div>

                {/* Analysis */}
                <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl flex items-start gap-3">
                    <Info className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-blue-800 leading-relaxed">
                      {result.description}
                    </p>
                </div>

                {/* Charts */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <MonthlyProductionChart data={result.monthlyProduction} />
                  </div>
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <YearlyDistributionChart mean={result.yearlyMean} stdDev={result.yearlyStdDev} />
                  </div>
                </div>

                {/* Data Table */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                   <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50">
                     <h3 className="font-semibold text-slate-800">Monthly Detailed Data</h3>
                     <button 
                       onClick={handleDownloadExcel}
                       className="flex items-center text-sm bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded transition-colors"
                     >
                       <Download className="w-4 h-4 mr-2" />
                       Export Excel
                     </button>
                   </div>
                   <div className="overflow-x-auto">
                     <table className="w-full text-sm text-left">
                       <thead className="bg-slate-50 text-slate-500 font-medium">
                         <tr>
                           {result.monthlyProduction.map(d => (
                             <th key={d.month} className="px-4 py-3">{d.month}</th>
                           ))}
                         </tr>
                       </thead>
                       <tbody className="divide-y divide-slate-100">
                         <tr>
                           {result.monthlyProduction.map(d => (
                             <td key={d.month} className="px-4 py-3 text-slate-700">{d.energy}</td>
                           ))}
                         </tr>
                       </tbody>
                     </table>
                   </div>
                </div>

              </>
            )}
          </div>

        </div>
      </main>
    </div>
  );
};

export default App;