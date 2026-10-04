import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRoutine } from "@/app/providers/RoutineContext"; // QEYD: Əgər əvvəlki fayllarda yol "context/RoutineContext" idisə, ona diqqət edərsən.
import BrowseWorkouts from '@/client/features/workouts/pages/BrowseWorkouts'; // Find Plan üçün

// Child Components (Yenilədiyimiz Hibrid komponentlər)
import RoutinesHeader from '@/client/features/dashboard/my-routines/components/RoutinesHeader';
import RoutinesTabs from '@/client/features/dashboard/my-routines/components/RoutinesTabs';
import ActivePlansList from '@/client/features/dashboard/my-routines/components/ActivePlansList';
import EmptyState from '@/client/features/dashboard/my-routines/components/EmptyState';

const MyRoutines = () => {
    const navigate = useNavigate();
    const { myRoutines } = useRoutine(); // Qlobal datanı çəkirik

    // Local State (Tab keçidləri üçün)
    const [activeTab, setActiveTab] = useState('my-plans');

    // --- MƏNTİQ HİSSƏSİ (Logic Layer) ---

    // 1. Datanı filterləyirik (Custom vs Library)
    const customPlans = myRoutines.filter(r => r.isCustom === true);
    const libraryPlans = myRoutines.filter(r => r.isCustom !== true);

    // 2. Ümumiyyətlə plan varmı?
    const hasAnyPlans = myRoutines.length > 0;

    // --- GÖRÜNÜŞ HİSSƏSİ (Render Layer) ---
    return (
        <div className="space-y-6 pb-20">

            {/* A. Header (Başlıq və Create Button) */}
            <RoutinesHeader onCreate={() => navigate('/builder')} />

            {/* B. Tablar (My Plans | Find Plan) */}
            <RoutinesTabs activeTab={activeTab} setActiveTab={setActiveTab} />

            {/* C. Məzmun (Dəyişən hissə) */}
            <div className="min-h-[400px]">

                {/* Əgər 'My Plans' tabındayıqsa: */}
                {activeTab === 'my-plans' ? (
                    hasAnyPlans ? (
                        // Plan varsa Siyahını göstər
                        <ActivePlansList
                            customPlans={customPlans}
                            libraryPlans={libraryPlans}
                        />
                    ) : (
                        // Plan yoxdursa Boş Ekranı göstər
                        <EmptyState
                            onFindClick={() => setActiveTab('find-plan')}
                            onCreateClick={() => navigate('/builder')}
                        />
                    )
                ) : (
                    // Əgər 'Find Plan' tabındayıqsa:
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <BrowseWorkouts embedded={true} />
                    </div>
                )}

            </div>
        </div>
    );
};

export default MyRoutines;