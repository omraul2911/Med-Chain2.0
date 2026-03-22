import React, { useEffect, useState } from 'react';
import { useWallet } from '../hooks/useWallet';
import { useContract } from '../hooks/useContract';
import { PatientDashboard } from './PatientDashboard';
import { DoctorDashboard } from './DoctorDashboard';
import { LandingPage } from './LandingPage';
import { Spinner } from '../components/ui/Spinner';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { User, Stethoscope } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { saveUserName } from '../utils/nameStorage';
import { getHospitals, createHospital, registerDoctor as registerDoctorAPI } from '../utils/api';

export const DashboardRouter = () => {
    const { account, isConnecting, isInitializing } = useWallet();
    const { getRole, registerRole } = useContract();
    const [role, setRole] = useState(null); // 'patient', 'doctor', or ''
    const [loading, setLoading] = useState(false);
    const [fullName, setFullName] = useState('');
    const [nameError, setNameError] = useState('');
    
    // Doctor flow states
    const [isDoctorFlow, setIsDoctorFlow] = useState(false);
    const [hospitals, setHospitals] = useState([]);
    const [selectedHospitalId, setSelectedHospitalId] = useState('');
    const [isCreatingHospital, setIsCreatingHospital] = useState(false);
    const [newHospitalName, setNewHospitalName] = useState('');
    const [hospitalError, setHospitalError] = useState('');

    const navigate = useNavigate();

    useEffect(() => {
        const checkRole = async () => {
            if (account) {
                setLoading(true);
                const userRole = await getRole(account);
                console.log("Checked Role for", account, ":", userRole);
                setRole(userRole);
                setLoading(false);
            } else {
                setRole(null);
            }
        };
        checkRole();
    }, [account, getRole]);

    const handleRoleRegister = async (selectedRole) => {
        if (!fullName.trim()) {
            setNameError('Please enter your full name before continuing');
            return;
        }
        setNameError('');

        if (selectedRole === 'patient') {
            const success = await registerRole('patient');
            if (success) {
                saveUserName(account, fullName.trim());
                setRole('patient');
            }
            return;
        }

        if (selectedRole === 'doctor') {
            if (!isDoctorFlow) {
                // Fetch hospitals and open doctor flow form instead of proceeding immediately
                setIsDoctorFlow(true);
                setLoading(true);
                try {
                    const res = await getHospitals();
                    setHospitals(res.data);
                } catch (e) {
                    console.error("Error fetching hospitals:", e);
                } finally {
                    setLoading(false);
                }
                return;
            }

            // Doctor flow validation
            setHospitalError('');
            let finalHospitalId = selectedHospitalId;

            if (isCreatingHospital) {
                if (!newHospitalName.trim()) {
                    setHospitalError('Please enter a hospital name');
                    return;
                }
                setLoading(true);
                try {
                    const res = await createHospital(newHospitalName.trim());
                    finalHospitalId = res.data._id;
                } catch (e) {
                    setHospitalError('Failed to create hospital');
                    setLoading(false);
                    return;
                }
            } else if (!finalHospitalId) {
                setHospitalError('Please select a hospital');
                return;
            }

            setLoading(true);
            try {
                // Save to Backend Database
                await registerDoctorAPI({
                    name: fullName.trim(),
                    walletAddress: account,
                    hospitalId: finalHospitalId
                });

                // Register smart contract role
                const success = await registerRole('doctor');
                if (success) {
                    saveUserName(account, fullName.trim());
                    setRole('doctor');
                }
            } catch (e) {
                setHospitalError('Failed to register doctor in backend');
                console.error(e);
            } finally {
                setLoading(false);
            }
        }
    };

    if (isConnecting || loading || isInitializing) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-50">
                <Spinner size="lg" />
            </div>
        );
    }

    if (!account) {
        return <LandingPage />;
    }

    if (role === 'patient') {
        return <PatientDashboard />;
    }

    if (role === 'doctor') {
        return <DoctorDashboard />;
    }

    // Role Selection Screen
    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
            <div className="max-w-4xl w-full">
                <div className="text-center mb-12">
                    <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
                        Welcome to MedChain
                    </h1>
                    <p className="mt-4 text-xl text-gray-600">
                        Please select your role to continue
                    </p>
                </div>

                <div className="grid md:grid-cols-2 gap-8">
                    {/* Common Name Input (Always shown before role selection) */}
                    {!isDoctorFlow && (
                        <div className="md:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-4">
                            <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 mb-2">
                                Enter Your Full Name
                            </label>
                            <input
                                type="text"
                                id="fullName"
                                value={fullName}
                                onChange={(e) => {
                                    setFullName(e.target.value);
                                    if (e.target.value.trim()) setNameError('');
                                }}
                                className={`w-full px-4 py-3 rounded-lg border focus:ring-2 focus:outline-none transition-colors ${nameError ? 'border-red-500 focus:ring-red-200' : 'border-gray-300 focus:ring-primary-200 focus:border-primary-500'
                                    }`}
                                placeholder="e.g. John Doe"
                            />
                            {nameError && <p className="mt-2 text-sm text-red-600">{nameError}</p>}
                        </div>
                    )}

                    {!isDoctorFlow ? (
                        <>
                            {/* Patient Card */}
                            <Card className="hover:ring-4 hover:ring-primary-100 transition-all cursor-pointer group" onClick={() => handleRoleRegister('patient')}>
                                <CardContent className="p-8 text-center flex flex-col items-center h-full justify-between">
                                    <div className="bg-primary-50 p-6 rounded-full group-hover:bg-primary-100 transition-colors">
                                        <User className="h-12 w-12 text-primary-600" />
                                    </div>
                                    <div className="mt-6">
                                        <h3 className="text-xl font-bold text-gray-900">I am a Patient</h3>
                                        <p className="mt-2 text-gray-500">
                                            Store your medical records securely, manage access controls, and own your data.
                                        </p>
                                    </div>
                                    <Button className="mt-8 w-full">Continue as Patient</Button>
                                </CardContent>
                            </Card>

                            {/* Doctor Card */}
                            <Card className="hover:ring-4 hover:ring-primary-100 transition-all cursor-pointer group" onClick={() => handleRoleRegister('doctor')}>
                                <CardContent className="p-8 text-center flex flex-col items-center h-full justify-between">
                                    <div className="bg-green-50 p-6 rounded-full group-hover:bg-green-100 transition-colors">
                                        <Stethoscope className="h-12 w-12 text-green-600" />
                                    </div>
                                    <div className="mt-6">
                                        <h3 className="text-xl font-bold text-gray-900">I am a Doctor</h3>
                                        <p className="mt-2 text-gray-500">
                                            Access patient records with permission, review history, and provide better care.
                                        </p>
                                    </div>
                                    <Button variant="secondary" className="mt-8 w-full border-primary-600 text-primary-600 hover:bg-primary-50">Continue as Doctor</Button>
                                </CardContent>
                            </Card>
                        </>
                    ) : (
                        <div className="md:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 p-8">
                            <div className="text-center mb-6">
                                <div className="inline-flex bg-green-50 p-4 rounded-full mb-4">
                                    <Stethoscope className="h-8 w-8 text-green-600" />
                                </div>
                                <h2 className="text-2xl font-bold text-gray-900">Doctor Registration</h2>
                                <p className="text-gray-500 mt-2">Welcome, {fullName || 'Doctor'}. Please select your hospital.</p>
                            </div>

                            <div className="space-y-6">
                                {/* Hospital Selection */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Select Hospital</label>
                                    <select
                                        value={isCreatingHospital ? 'create_new' : selectedHospitalId}
                                        onChange={(e) => {
                                            if (e.target.value === 'create_new') {
                                                setIsCreatingHospital(true);
                                                setSelectedHospitalId('');
                                            } else {
                                                setIsCreatingHospital(false);
                                                setSelectedHospitalId(e.target.value);
                                            }
                                            setHospitalError('');
                                        }}
                                        className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-200 focus:border-primary-500 outline-none"
                                    >
                                        <option value="" disabled>-- Select a Hospital --</option>
                                        {hospitals.map(h => (
                                            <option key={h._id} value={h._id}>{h.name}</option>
                                        ))}
                                        <option value="create_new">+ Create New Hospital</option>
                                    </select>
                                </div>

                                {isCreatingHospital && (
                                    <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                                        <label className="block text-sm font-medium text-gray-700 mb-2">New Hospital Name</label>
                                        <input
                                            type="text"
                                            value={newHospitalName}
                                            onChange={(e) => { setNewHospitalName(e.target.value); setHospitalError(''); }}
                                            className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-200 focus:border-primary-500 outline-none"
                                            placeholder="e.g. City General Hospital"
                                        />
                                    </div>
                                )}
                                
                                {hospitalError && <p className="text-sm text-red-600">{hospitalError}</p>}

                                <div className="flex gap-4 pt-4">
                                    <Button variant="secondary" className="w-1/3" onClick={() => setIsDoctorFlow(false)}>
                                        Back
                                    </Button>
                                    <Button className="w-2/3 bg-green-600 hover:bg-green-700 focus:ring-green-200" onClick={() => handleRoleRegister('doctor')}>
                                        Complete Registration
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
