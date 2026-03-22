import React, { useState, useEffect } from 'react';
import { useContract } from '../../hooks/useContract';
import { Button } from '../ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/Card';
import { UserPlus } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { getHospitals, getDoctors } from '../../utils/api';
import { formatAddress } from '../../utils/formatters';

export const GrantAccessForm = ({ onSuccess }) => {
    const [hospitals, setHospitals] = useState([]);
    const [selectedHospitalId, setSelectedHospitalId] = useState('');
    const [availableDoctors, setAvailableDoctors] = useState([]);
    const [doctorAddress, setDoctorAddress] = useState('');
    
    const [isFetchingHospitals, setIsFetchingHospitals] = useState(true);
    const [isFetchingDoctors, setIsFetchingDoctors] = useState(false);

    const { grantAccess, isLoading: contractLoading } = useContract();
    const { showToast } = useToast();

    // Fetch hospitals on mount
    useEffect(() => {
        const fetchAllHospitals = async () => {
            setIsFetchingHospitals(true);
            try {
                const res = await getHospitals();
                setHospitals(res.data);
            } catch (error) {
                console.error("Error fetching hospitals:", error);
                showToast("Failed to load hospitals", "error");
            } finally {
                setIsFetchingHospitals(false);
            }
        };

        fetchAllHospitals();
    }, []);

    // Fetch doctors when a hospital is selected
    useEffect(() => {
        if (!selectedHospitalId) {
            setAvailableDoctors([]);
            setDoctorAddress('');
            return;
        }

        const fetchHospitalDoctors = async () => {
            setIsFetchingDoctors(true);
            setDoctorAddress(''); // Reset doctor selection
            try {
                const res = await getDoctors(selectedHospitalId);
                setAvailableDoctors(res.data);
            } catch (error) {
                console.error("Error fetching available doctors:", error);
                showToast("Failed to load doctors", "error");
            } finally {
                setIsFetchingDoctors(false);
            }
        };

        fetchHospitalDoctors();
    }, [selectedHospitalId]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!doctorAddress) {
            showToast('Please select a doctor', 'error');
            return;
        }

        const success = await grantAccess(doctorAddress);
        if (success) {
            setDoctorAddress('');
            setSelectedHospitalId('');
            if (onSuccess) onSuccess();
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Grant Doctor Access</CardTitle>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Hospital Selection */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700">
                            Select Hospital
                        </label>
                        <select
                            className="mt-1 block w-full pl-3 pr-10 py-2 border-gray-300 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm rounded-md border bg-white"
                            value={selectedHospitalId}
                            onChange={(e) => setSelectedHospitalId(e.target.value)}
                            disabled={contractLoading || isFetchingHospitals}
                        >
                            <option value="">-- Choose a hospital --</option>
                            {hospitals.map((h) => (
                                <option key={h._id} value={h._id}>{h.name}</option>
                            ))}
                        </select>
                        {isFetchingHospitals && (
                            <p className="mt-2 text-xs text-primary-600">Loading hospitals...</p>
                        )}
                    </div>

                    {/* Doctor Selection */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700">
                            Select Doctor
                        </label>
                        <select
                            className="mt-1 block w-full pl-3 pr-10 py-2 border-gray-300 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm rounded-md border bg-white disabled:bg-gray-100 disabled:text-gray-500"
                            value={doctorAddress}
                            onChange={(e) => setDoctorAddress(e.target.value)}
                            disabled={contractLoading || isFetchingDoctors || !selectedHospitalId}
                        >
                            <option value="">-- Choose a doctor --</option>
                            {availableDoctors.map((doc) => (
                                <option key={doc._id} value={doc.walletAddress}>
                                    {doc.name} ({formatAddress(doc.walletAddress)})
                                </option>
                            ))}
                        </select>
                        {isFetchingDoctors && (
                            <p className="mt-2 text-xs text-primary-600">Loading doctors for this hospital...</p>
                        )}
                        {!isFetchingDoctors && selectedHospitalId && availableDoctors.length === 0 && (
                            <p className="mt-2 text-xs text-red-500">No registered doctors found in this hospital.</p>
                        )}
                    </div>

                    <p className="text-xs text-gray-500">
                        The selected doctor will be granted access to decrypt and view all your stored records.
                    </p>

                    <Button
                        type="submit"
                        isLoading={contractLoading}
                        disabled={!doctorAddress || contractLoading}
                        className="w-full"
                    >
                        <UserPlus className="h-4 w-4 mr-2" />
                        Grant Access
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
};
