import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, GraduationCap } from 'lucide-react';
import { useAuth, errorMessage } from '../contexts/AuthContext';
import { Alert, Button, Card, Field, Input, Select } from '../components/ui';

const courses = [
  'BS Information Technology',
  'BS Computer Science',
  'BS Information Systems',
  'BS Computer Engineering',
  'Associate in Computer Technology',
  'Other IT-related program',
];

export default function RegisterPage() {
  const { register, runtime } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    institution: '',
    course: courses[0],
    yearLevel: 1,
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await register({
        email: form.email.trim(),
        password: form.password,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        institution: form.institution.trim(),
        course: form.course,
        yearLevel: Number(form.yearLevel),
      });
      navigate('/app', { replace: true });
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy-50/60 px-4 py-10 sm:px-8">
      <div className="mx-auto w-full max-w-3xl">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-teal-300">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span className="font-display text-lg font-semibold text-navy-900">SkillFolio</span>
          </Link>
          <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-500 hover:text-navy-800">
            <ArrowLeft className="h-4 w-4" /> Back to sign in
          </Link>
        </div>

        <div className="mt-6">
          <h1 className="font-display text-3xl font-semibold text-navy-900">Create your student account</h1>
          <p className="mt-1.5 text-sm text-navy-500">
            This creates a student account only. Administrator accounts are provisioned separately by the institution.
          </p>
        </div>

        <Card className="mt-6 p-6 sm:p-8">
          {error ? <div className="mb-5"><Alert tone="danger">{error}</Alert></div> : null}
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="First name" required>
                <Input required value={form.firstName} onChange={(event) => set('firstName', event.target.value)} autoComplete="given-name" />
              </Field>
              <Field label="Last name" required>
                <Input required value={form.lastName} onChange={(event) => set('lastName', event.target.value)} autoComplete="family-name" />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email address" required hint="used to sign in">
                <Input type="email" required value={form.email} onChange={(event) => set('email', event.target.value)} autoComplete="email" placeholder="you@institution.edu" />
              </Field>
              <Field label="Year level" required>
                <Select value={form.yearLevel} onChange={(event) => set('yearLevel', Number(event.target.value))}>
                  {[1, 2, 3, 4, 5].map((year) => (
                    <option key={year} value={year}>{year === 5 ? '5th year or beyond' : `Year ${year}`}</option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Institution" required>
                <Input required value={form.institution} onChange={(event) => set('institution', event.target.value)} placeholder="Northbridge Institute of Technology" />
              </Field>
              <Field label="Course / program" required>
                <Select value={form.course} onChange={(event) => set('course', event.target.value)}>
                  {courses.map((course) => <option key={course} value={course}>{course}</option>)}
                </Select>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Password" required hint="8+ characters, letter and number">
                <Input type="password" required minLength={8} value={form.password} onChange={(event) => set('password', event.target.value)} autoComplete="new-password" />
              </Field>
              <Field label="Confirm password" required>
                <Input type="password" required minLength={8} value={form.confirmPassword} onChange={(event) => set('confirmPassword', event.target.value)} autoComplete="new-password" />
              </Field>
            </div>

            <Alert tone="info">
              {runtime?.mode === 'static'
                ? 'Static demo mode: this account and its records live only in this browser. There is no email verification, and local storage is not a secure account system.'
                : 'Server mode: your account is stored in the school database with a salted scrypt password hash. Email verification is not configured on this deployment, so records may still require administrator verification.'}
            </Alert>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-navy-400">By creating an account you agree to keep demo records clearly labelled as such.</p>
              <Button type="submit" loading={submitting}>Create student account</Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
