import { LoginForm } from '../../components/LoginForm';

export const DonorLogin = () => <LoginForm roleKey="DONOR" />;
export const RequesterLogin = () => <LoginForm roleKey="REQUESTER" />;
export const HospitalLogin = () => <LoginForm roleKey="HOSPITAL" />;
export const BloodBankLogin = () => <LoginForm roleKey="BLOOD_BANK" />;
export const AdminLogin = () => <LoginForm roleKey="ADMIN" />;
