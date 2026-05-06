'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Timestamp, addDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { clientDb as db } from '@/lib/firebase/firestore';
import {
    FaArrowLeft,
    FaCalendarAlt,
    FaCheckCircle,
    FaClock,
    FaExclamationCircle,
    FaMapMarkerAlt,
    FaTag,
    FaUserFriends,
    FaChevronDown,
    FaPlus
} from 'react-icons/fa';
import { normalizeImageUrl } from '@/lib/media';

interface ClassItem {
    id: string;
    title: string;
    subtitle?: string;
    description: string;
    schedule: string;
    price: number;
    level: string;
    category: string;
    instructor?: string;
    duration?: number;
    location?: string;
    isActive: boolean;
    slug: string;
    spotsLeft?: number;
    totalSpots?: number;
    image?: string;
    segments?: { time: string; name: string; detail: string }[];
}

interface RegistrationForm {
    fullName: string;
    email: string;
    phone: string;
    emergencyContact: string;
    healthNotes: string;
    experience: string;
    heardAboutUs: string;
    agreeToTerms: boolean;
}

const C = {
    cream: '#F7F1E1',
    dark: '#66371B',
    tan: '#8A6240',
    accent: '#7ACC7A',
    lightCream: '#F0E8D8',
    muted: '#9B7A5C',
    pale: '#E8DCC8',
    white: '#FFFFFF',
};

const experienceLevels = [
    'Complete beginner — never tried yoga',
    'Tried a few classes before',
    'Regular practitioner (1–2x/week)',
    'Experienced practitioner (3+ x/week)',
];

export default function ClassDetailsPage() {
    const params = useParams();
    const slug = typeof params.slug === 'string' ? params.slug : '';

    const [classItem, setClassItem] = useState<ClassItem | null>(null);
    const [loadingClass, setLoadingClass] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [submitError, setSubmitError] = useState('');
    const [alreadyRegistered, setAlreadyRegistered] = useState(false);

    const [form, setForm] = useState<RegistrationForm>({
        fullName: '', email: '', phone: '', emergencyContact: '', healthNotes: '',
        experience: '', heardAboutUs: '', agreeToTerms: false,
    });

    const [errors, setErrors] = useState<Partial<Record<keyof RegistrationForm, string>>>({});

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                const q = query(collection(db, 'classes'), where('slug', '==', slug));
                const snap = await getDocs(q);
                if (!snap.empty && mounted) {
                    const firstDoc = snap.docs[0];
                    if (firstDoc) {
                        const docData = firstDoc.data() as Omit<ClassItem, 'id'>;
                        setClassItem({ id: firstDoc.id, ...docData });
                    }
                }
            } catch (err) {
                console.error('Firestore error:', err);
            } finally {
                if (mounted) setLoadingClass(false);
            }
        })();
        return () => { mounted = false; };
    }, [slug]);

    const validate = (): boolean => {
        const next: typeof errors = {};
        if (!form.fullName.trim()) next.fullName = 'Full name is required.';
        if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
            next.email = 'A valid email address is required.';
        if (!form.phone.trim()) next.phone = 'Phone number is required.';
        if (!form.experience) next.experience = 'Please select your experience level.';
        if (!form.agreeToTerms) next.agreeToTerms = 'You must agree to the terms to continue.';
        setErrors(next);
        return Object.keys(next).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validate() || !classItem) return;
        setSubmitting(true);
        setSubmitError('');

        try {
            const dupQ = query(
                collection(db, 'class_registrations'),
                where('email', '==', form.email.toLowerCase()),
                where('classSlug', '==', slug),
            );
            const dupSnap = await getDocs(dupQ);
            if (!dupSnap.empty) {
                setAlreadyRegistered(true);
                setSubmitting(false);
                return;
            }

            await addDoc(collection(db, 'class_registrations'), {
                classId: classItem.id,
                classSlug: slug,
                classTitle: classItem.title,
                classSchedule: classItem.schedule,
                classPrice: classItem.price,
                fullName: form.fullName.trim(),
                email: form.email.trim().toLowerCase(),
                phone: form.phone.trim(),
                emergencyContact: form.emergencyContact.trim(),
                healthNotes: form.healthNotes.trim(),
                experience: form.experience,
                heardAboutUs: form.heardAboutUs,
                status: 'pending',
                registeredAt: Timestamp.now(),
            });

            setSubmitted(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (err) {
            setSubmitError(err instanceof Error ? err.message : 'Something went wrong.');
        } finally {
            setSubmitting(false);
        }
    };

    if (loadingClass) return (
        <div className="flex min-h-[60vh] items-center justify-center" style={{ backgroundColor: C.cream }}>
            <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-[var(--color-tan)]" />
        </div>
    );

    if (!classItem) return (
        <div className="flex min-h-[60vh] items-center justify-center px-4" style={{ backgroundColor: C.cream }}>
            <div className="text-center">
                <FaExclamationCircle className="mx-auto mb-4 text-4xl" style={{ color: C.tan }} />
                <h1 className="text-2xl font-bold" style={{ color: C.dark }}>Class not found</h1>
                <Link href="/classes" style={{ backgroundColor: C.tan, color: C.white }} className="mt-6 inline-block rounded-full px-8 py-3 text-sm font-bold">Back to Classes</Link>
            </div>
        </div>
    );

    if (submitted) return (
        <div className="flex min-h-[70vh] items-center justify-center px-4 py-20" style={{ backgroundColor: C.cream }}>
            <div className="mx-auto max-w-lg rounded-3xl border border-[var(--color-pale)] bg-white p-10 text-center shadow-xl sm:p-12">
                <FaCheckCircle className="mx-auto mb-6 text-5xl" style={{ color: C.accent }} />
                <h2 className="text-2xl font-bold" style={{ color: C.dark }}>You're on the list!</h2>
                <p className="mt-4 text-sm font-medium leading-relaxed" style={{ color: C.muted }}>
                    We've received your registration for <strong>{classItem.title}</strong>. See you on the mat!
                </p>
                <div className="yipn-events mt-10">
                   <Link href="/classes" className="btn-primary" style={{ padding: '14px 32px', borderRadius: 100, fontSize: 14 }}>Back to Classes</Link>
                </div>
            </div>
        </div>
    );

    return (
        <div style={{ backgroundColor: C.cream }} className="pb-24 sm:pb-32">
            {/* Hero Header */}
            <div className="relative h-[40vh] min-h-[380px] w-full overflow-hidden sm:h-[48vh]" style={{ backgroundColor: C.dark }}>
                <img 
                    src={normalizeImageUrl(classItem.image)} 
                    alt={classItem.title}
                    className="h-full w-full object-cover opacity-40"
                    style={{ height: 'auto', width: 'auto', minHeight: '100%', minWidth: '100%' }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[rgba(102,55,27,0.9)] via-[rgba(102,55,27,0.4)] to-transparent" />
                <div className="absolute inset-x-0 bottom-0 px-6 pb-12 sm:px-12 sm:pb-20">
                    <div className="mx-auto max-w-5xl">
                        <Link href="/classes" className="mb-6 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[2px] text-[var(--color-pale)] transition hover:text-white sm:text-xs">
                            <FaArrowLeft /> Back to Classes
                        </Link>
                        <h1 className="serif text-4xl font-bold leading-tight text-white sm:text-5xl md:text-6xl">{classItem.title}</h1>
                        <p className="mt-4 max-w-2xl text-base text-white/80 sm:text-lg">{classItem.subtitle}</p>
                    </div>
                </div>
            </div>

            <div className="mx-auto mt-12 max-w-5xl px-6 sm:mt-16">
                <div className="grid gap-12 lg:grid-cols-5">
                    {/* Left Column */}
                    <div className="lg:col-span-3">
                        <section className="mb-12">
                            <h2 className="serif mb-6 text-2xl font-bold" style={{ color: C.dark }}>About this Session</h2>
                            <p className="text-base leading-relaxed" style={{ color: C.muted }}>{classItem.description}</p>
                            
                            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2">
                                <DetailItem icon={<FaCalendarAlt />} label="Schedule" value={classItem.schedule} />
                                <DetailItem icon={<FaClock />} label="Duration" value={`${classItem.duration || 60} min`} />
                                <DetailItem icon={<FaUserFriends />} label="Level" value={classItem.level} />
                                <DetailItem icon={<FaTag />} label="Investment" value={`Ksh ${classItem.price.toLocaleString()}`} />
                            </div>
                        </section>

                        {/* Session Breakdown */}
                        {classItem.segments && classItem.segments.length > 0 && (
                            <section className="mb-12">
                                <h2 className="serif mb-8 text-2xl font-bold" style={{ color: C.dark }}>Session Breakdown</h2>
                                <div className="space-y-4">
                                    {classItem.segments.map((seg, i) => (
                                        <div key={i} className="group flex flex-col gap-6 rounded-2xl border border-[var(--color-pale)] bg-white p-6 transition-all hover:border-[var(--color-tan)] sm:flex-row">
                                            <div className="flex h-12 w-full shrink-0 flex-row items-center justify-center gap-3 rounded-xl bg-[var(--color-light-cream)] text-[10px] font-bold tracking-widest text-[var(--color-tan)] sm:w-28 sm:flex-col sm:gap-0.5">
                                                <span>{seg.time.split(' – ')[0]}</span>
                                                <FaChevronDown className="opacity-30 sm:rotate-0 rotate-[-90deg]" size={8} />
                                                <span>{seg.time.split(' – ')[1]}</span>
                                            </div>
                                            <div>
                                                <h4 className="text-base font-bold transition-colors group-hover:text-[var(--color-tan)]" style={{ color: C.dark }}>{seg.name}</h4>
                                                <p className="mt-1 text-sm leading-relaxed" style={{ color: C.muted }}>{seg.detail}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}
                    </div>

                    {/* Right Column: Registration Form */}
                    <div className="lg:col-span-2">
                        <div className="sticky top-24 rounded-3xl border border-[var(--color-pale)] bg-white p-8 shadow-lg sm:p-10">
                            <h3 className="mb-6 text-xl font-bold" style={{ color: C.dark }}>Reserve Your Spot</h3>
                            {alreadyRegistered && (
                                <div className="mb-6 rounded-xl bg-amber-50 p-4 text-[11px] font-bold text-amber-800 border border-amber-200">
                                    You have already registered for this session with this email.
                                </div>
                            )}
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div>
                                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-[1.5px]" style={{ color: C.muted }}>Full Name</label>
                                    <input type="text" {...field('fullName', setForm, form)} style={{ borderColor: errors.fullName ? '#ef4444' : C.pale, color: C.dark }} className="w-full rounded-xl border bg-white px-4 py-3 text-sm focus:border-[var(--color-tan)] focus:outline-none focus:ring-1 focus:ring-[var(--color-tan)] transition-all" placeholder="Amina Wanjiru" />
                                </div>
                                <div>
                                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-[1.5px]" style={{ color: C.muted }}>Email</label>
                                    <input type="email" {...field('email', setForm, form)} style={{ borderColor: errors.email ? '#ef4444' : C.pale, color: C.dark }} className="w-full rounded-xl border bg-white px-4 py-3 text-sm focus:border-[var(--color-tan)] focus:outline-none focus:ring-1 focus:ring-[var(--color-tan)] transition-all" placeholder="you@example.com" />
                                </div>
                                <div>
                                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-[1.5px]" style={{ color: C.muted }}>Phone</label>
                                    <input type="tel" {...field('phone', setForm, form)} style={{ borderColor: errors.phone ? '#ef4444' : C.pale, color: C.dark }} className="w-full rounded-xl border bg-white px-4 py-3 text-sm focus:border-[var(--color-tan)] focus:outline-none focus:ring-1 focus:ring-[var(--color-tan)] transition-all" placeholder="+254 7XX XXX XXX" />
                                </div>
                                <div>
                                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-[1.5px]" style={{ color: C.muted }}>Experience</label>
                                    <select 
                                        value={form.experience} 
                                        onChange={e => setForm(p => ({ ...p, experience: e.target.value }))}
                                        style={{ borderColor: errors.experience ? '#ef4444' : C.pale, color: C.dark }}
                                        className="w-full rounded-xl border bg-white px-4 py-3 text-sm focus:border-[var(--color-tan)] focus:outline-none focus:ring-1 focus:ring-[var(--color-tan)] transition-all"
                                    >
                                        <option value="">Select level...</option>
                                        {experienceLevels.map(l => <option key={l} value={l}>{l}</option>)}
                                    </select>
                                </div>
                                <div className="pt-2">
                                    <label className="flex cursor-pointer items-start gap-3">
                                        <input 
                                            type="checkbox" 
                                            checked={form.agreeToTerms} 
                                            onChange={e => setForm(p => ({ ...p, agreeToTerms: e.target.checked }))}
                                            className="mt-1 h-4 w-4 rounded border-[var(--color-pale)] accent-[var(--color-tan)]"
                                        />
                                        <span className="text-[11px] font-medium leading-relaxed" style={{ color: C.muted }}>
                                            I agree to participate safely and understand sessions take place at Karen Village.
                                        </span>
                                    </label>
                                </div>
                                <div className="yipn-events mt-6">
                                    <button 
                                        type="submit" 
                                        disabled={submitting}
                                        className="btn-primary w-full py-4 text-sm rounded-xl"
                                    >
                                        {submitting ? 'Processing...' : `Reserve for Ksh ${classItem.price.toLocaleString()}`}
                                    </button>
                                </div>
                                <p className="mt-4 text-center text-[10px] font-bold uppercase tracking-widest" style={{ color: C.muted }}>Payment is made on the day of class</p>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function DetailItem({ icon, label, value }: { icon: any, label: string, value: string }) {
    return (
        <div className="flex items-center gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-light-cream)] text-[var(--color-tan)] text-base shadow-sm">
                {icon}
            </div>
            <div>
                <p className="text-[10px] font-bold uppercase tracking-[1.5px]" style={{ color: C.muted }}>{label}</p>
                <p className="text-sm font-bold" style={{ color: C.dark }}>{value}</p>
            </div>
        </div>
    );
}

function field(key: keyof RegistrationForm, setForm: any, form: any) {
    return {
        value: form[key] as string,
        onChange: (e: any) => setForm((p: any) => ({ ...p, [key]: e.target.value }))
    };
}