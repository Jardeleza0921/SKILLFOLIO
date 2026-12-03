import { useEffect, useRef, useState } from 'react';
import { BadgeCheck, Camera, Save, ShieldCheck, UserRound } from 'lucide-react';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { useAuth, errorMessage } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { dataAdapter } from '../../services';
import { Alert, Button, Card, CardHeader, Field, Input, PageHeader, Select, Spinner, Textarea } from '../../components/ui';
import { formatDate, initials } from '../../lib/utils';

interface ProfileForm {
  firstName: string;
  lastName: string;
  contactEmail: string;
  phone: string;
  address: string;
  institution: string;
  course: string;
  yearLevel: number;
  academicHistory: string;
  professionalSummary: string;
  careerInterests: string;
  technicalSkills: string;
  softSkills: string;
  photoUrl: string;
}

const toList = (value: string) =>
  value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

export default function StudentProfile() {
  const { data, loading, refresh } = useWorkspace();
  const { user, refreshSession, runtime } = useAuth();
  const { push } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<ProfileForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!data?.profile) return;
    const profile = data.profile;
    setForm({
      firstName: profile.firstName,
      lastName: profile.lastName,
      contactEmail: profile.contactEmail,
      phone: profile.phone ?? '',
      address: profile.address ?? '',
      institution: profile.institution,
      course: profile.course,
      yearLevel: profile.yearLevel,
      academicHistory: profile.academicHistory ?? '',
      professionalSummary: profile.professionalSummary ?? '',
      careerInterests: (profile.careerInterests ?? []).join(', '),
      technicalSkills: (profile.technicalSkills ?? []).join(', '),
      softSkills: (profile.softSkills ?? []).join(', '),
      photoUrl: profile.photoUrl ?? '',
    });
  }, [data?.profile]);

  if (loading || !data || !form) return <Spinner label="Loading your profile" />;

  const set = <K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) =>
    setForm((current) => (current ? { ...current, [key]: value } : current));

  const handleSave = async () => {
    setError(null);
    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError('First and last name are required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail)) {
      setError('A valid contact email is required.');
      return;
    }
    setSaving(true);
    try {
      await dataAdapter.runAction('profile.save', {
        patch: {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          contactEmail: form.contactEmail.trim(),
          phone: form.phone.trim() || null,
          address: form.address.trim() || null,
          institution: form.institution.trim(),
          course: form.course.trim(),
          yearLevel: Number(form.yearLevel),
          academicHistory: form.academicHistory.trim() || null,
          professionalSummary: form.professionalSummary.trim() || null,
          careerInterests: toList(form.careerInterests),
          technicalSkills: toList(form.technicalSkills),
          softSkills: toList(form.softSkills),
          photoUrl: form.photoUrl || null,
        },
      });
      await Promise.all([refresh(), refreshSession()]);
      push('Profile updated.', 'success');
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  const handlePhoto = async (file: File | undefined) => {
    if (!file || !dataAdapter.uploadFile) return;
    setUploading(true);
    try {
      const result = await dataAdapter.uploadFile(file);
      set('photoUrl', result.url);
      push('Photo uploaded. Save the profile to apply it.', 'success');
    } catch (uploadError) {
      push(errorMessage(uploadError), 'error');
    } finally {
      setUploading(false);
    }
  };

  const displayName = `${form.firstName} ${form.lastName}`.trim() || user?.name || '';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student profile"
        description="This information feeds your resume, portfolio and career validation. You control what the public portfolio shows."
        actions={<Button icon={Save} loading={saving} onClick={() => void handleSave()}>Save profile</Button>}
      />

      {error ? <Alert tone="danger">{error}</Alert> : null}

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="Personal information" description="Editable by you. Institution and course can be corrected by the registrar." />
          <div className="space-y-4 p-5">
            <div className="flex flex-wrap items-center gap-4">
              {form.photoUrl ? (
                <img src={form.photoUrl} alt={`${displayName} profile`} className="h-16 w-16 rounded-full object-cover ring-2 ring-white shadow" />
              ) : (
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-navy-100 font-display text-lg font-semibold text-navy-600">
                  {initials(displayName)}
                </span>
              )}
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(event) => void handlePhoto(event.target.files?.[0])}
                />
                <Button variant="secondary" size="sm" icon={Camera} loading={uploading} onClick={() => fileRef.current?.click()}>
                  Upload photo
                </Button>
                <p className="mt-1 text-[11px] text-navy-400">
                  {runtime?.mode === 'server' ? 'Up to 3 MB. Stored by the server file adapter.' : 'Demo: images up to 1.5 MB stay in browser storage.'}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="First name" required>
                <Input value={form.firstName} onChange={(event) => set('firstName', event.target.value)} />
              </Field>
              <Field label="Last name" required>
                <Input value={form.lastName} onChange={(event) => set('lastName', event.target.value)} />
              </Field>
              <Field label="Contact email" required>
                <Input type="email" value={form.contactEmail} onChange={(event) => set('contactEmail', event.target.value)} />
              </Field>
              <Field label="Phone">
                <Input value={form.phone} onChange={(event) => set('phone', event.target.value)} placeholder="Optional" />
              </Field>
            </div>

            <Field label="Address">
              <Input value={form.address} onChange={(event) => set('address', event.target.value)} placeholder="City, country" />
            </Field>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Institution" required className="sm:col-span-2">
                <Input value={form.institution} onChange={(event) => set('institution', event.target.value)} />
              </Field>
              <Field label="Year level" required>
                <Select value={form.yearLevel} onChange={(event) => set('yearLevel', Number(event.target.value))}>
                  {[1, 2, 3, 4, 5].map((year) => <option key={year} value={year}>{year === 5 ? '5+' : `Year ${year}`}</option>)}
                </Select>
              </Field>
            </div>

            <Field label="Course / program" required>
              <Input value={form.course} onChange={(event) => set('course', event.target.value)} />
            </Field>
          </div>
        </Card>

        <Card>
          <CardHeader title="Record verification" description="Where your profile data comes from." />
          <div className="space-y-3 p-5 text-sm">
            <div className="flex items-start justify-between gap-3 rounded-lg border border-navy-100 p-3">
              <div>
                <p className="font-medium text-navy-800">Personal details & skills</p>
                <p className="text-xs text-navy-400">Student-entered</p>
              </div>
              <span className="flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                <UserRound className="h-3 w-3" /> You
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 rounded-lg border border-navy-100 p-3">
              <div>
                <p className="font-medium text-navy-800">Grade records</p>
                <p className="text-xs text-navy-400">Registrar-verified records are marked separately on the academic page.</p>
              </div>
              <span className="flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700">
                <ShieldCheck className="h-3 w-3" /> Registrar
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 rounded-lg border border-navy-100 p-3">
              <div>
                <p className="font-medium text-navy-800">Competencies</p>
                <p className="text-xs text-navy-400">Only assessment, project, certification or administrator evidence raises a level.</p>
              </div>
              <span className="flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                <BadgeCheck className="h-3 w-3" /> Evidence
              </span>
            </div>
            <p className="pt-1 text-xs leading-relaxed text-navy-400">
              Profile last updated {formatDate(data.profile?.updatedAt)}. Self-declared technical skills are shown to you and
              included in your portfolio, but they never count as verified competency evidence.
            </p>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Professional profile" description="Used in your resume and public portfolio." />
        <div className="space-y-4 p-5">
          <Field label="Professional summary" hint={`${form.professionalSummary.length}/600`}>
            <Textarea
              rows={4}
              maxLength={600}
              value={form.professionalSummary}
              onChange={(event) => set('professionalSummary', event.target.value)}
              placeholder="What you build, how you work, and the direction you are heading."
            />
          </Field>
          <Field label="Academic history">
            <Textarea
              rows={3}
              value={form.academicHistory}
              onChange={(event) => set('academicHistory', event.target.value)}
              placeholder="Scholarships, honours, relevant coursework or academic milestones."
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Career interests" hint="comma separated">
              <Textarea rows={3} value={form.careerInterests} onChange={(event) => set('careerInterests', event.target.value)} placeholder="Frontend Developer, Data Analyst" />
            </Field>
            <Field label="Technical skills" hint="comma separated">
              <Textarea rows={3} value={form.technicalSkills} onChange={(event) => set('technicalSkills', event.target.value)} placeholder="React, SQL, Linux" />
            </Field>
            <Field label="Soft skills" hint="comma separated">
              <Textarea rows={3} value={form.softSkills} onChange={(event) => set('softSkills', event.target.value)} placeholder="Communication, mentoring" />
            </Field>
          </div>
          <div className="flex justify-end">
            <Button icon={Save} loading={saving} onClick={() => void handleSave()}>Save profile</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
