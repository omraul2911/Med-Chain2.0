import React, { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { useToast } from '../../context/ToastContext';
import { useWallet } from '../../hooks/useWallet';
import { ethers } from 'ethers';
import { CONTRACT_ADDRESS } from '../../constants/contractAddress';
import { CONTRACT_ABI } from '../../constants/contractABI';
import { getUserName } from '../../utils/nameStorage';
import { formatAddress } from '../../utils/formatters';
import { Spinner } from '../ui/Spinner';

export const PatientSearch = ({ onSearch }) => {
    const [address, setAddress] = useState('');
    const [authorizedPatients, setAuthorizedPatients] = useState([]);
    const [isFetching, setIsFetching] = useState(true);
    
    const { showToast } = useToast();
    const { provider, account } = useWallet();

    useEffect(() => {
        const fetchAuthorizedPatients = async () => {
            if (!provider || !account) return;
            setIsFetching(true);
            try {
                const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
                
                const granted = await contract.queryFilter('AccessGranted');
                const revoked = await contract.queryFilter('AccessRevoked');

                const myGranted = granted.filter(e => e.args[1].toLowerCase() === account.toLowerCase());
                const myRevoked = revoked.filter(e => e.args[1].toLowerCase() === account.toLowerCase());

                const statusMap = {};
                const accessEvents = [...myGranted, ...myRevoked].sort((a, b) => {
                    if (a.blockNumber !== b.blockNumber) return a.blockNumber - b.blockNumber;
                    return (a.logIndex || 0) - (b.logIndex || 0);
                });

                accessEvents.forEach(e => {
                    const evtName = e.eventName || (e.fragment && e.fragment.name);
                    statusMap[e.args[0].toLowerCase()] = evtName === 'AccessGranted';
                });

                const patients = Object.keys(statusMap).filter(addr => statusMap[addr]);
                setAuthorizedPatients(patients);
            } catch (error) {
                console.error("Error fetching patients:", error);
                showToast("Failed to fetch authorized patients", "error");
            } finally {
                setIsFetching(false);
            }
        };

        fetchAuthorizedPatients();
    }, [provider, account]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!address) {
            showToast('Please select a patient', 'error');
            return;
        }
        onSearch(address);
    };

    return (
        <Card className="mb-6">
            <CardContent className="p-6">
                <form onSubmit={handleSubmit} className="flex gap-4">
                    <div className="flex-1">
                        <label htmlFor="patient-select" className="sr-only">Select Patient</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Search className="h-5 w-5 text-gray-400" />
                            </div>
                            <select
                                id="patient-select"
                                className="block w-full pl-10 pr-10 py-2 border border-gray-300 rounded-md leading-5 bg-white focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                                value={address}
                                onChange={(e) => setAddress(e.target.value)}
                                disabled={isFetching}
                            >
                                <option value="" disabled>
                                    {isFetching ? 'Loading authorized patients...' : '-- Select Authorized Patient --'}
                                </option>
                                {authorizedPatients.map((patientAddr) => {
                                    const name = getUserName(patientAddr);
                                    return (
                                        <option key={patientAddr} value={patientAddr}>
                                            {name ? `${name} (${formatAddress(patientAddr)})` : formatAddress(patientAddr)}
                                        </option>
                                    );
                                })}
                            </select>
                        </div>
                    </div>
                    <Button type="submit" disabled={isFetching || !address}>
                        View Records
                    </Button>
                </form>
                {!isFetching && authorizedPatients.length === 0 && (
                    <p className="mt-4 text-sm text-gray-500">
                        No patients have granted you access to their records yet.
                    </p>
                )}
            </CardContent>
        </Card>
    );
};
