import type { AuthUser } from '@/types/auth'

export type AuthStep =
  | 'phone'
  | 'otp'
  | 'password'
  | 'reset-otp'
  | 'reset-password'
  | 'set-password'

export interface AuthFlowState {
  step: AuthStep
  phone: string
  otp: string
  password: string
  newPassword: string
  confirmPassword: string
  hasPassword: boolean
  isRegistered: boolean
  secondsLeft: number
  fieldError: string | null
  generalError: string | null
  isOtpInvalid: boolean
  authenticatedUser: AuthUser | null
}

export type AuthFlowAction =
  | { type: 'SET_PHONE'; phone: string }
  | { type: 'SET_OTP'; otp: string }
  | { type: 'SET_PASSWORD'; password: string }
  | { type: 'SET_NEW_PASSWORD'; value: string }
  | { type: 'SET_CONFIRM_PASSWORD'; value: string }
  | { type: 'SET_FIELD_ERROR'; message: string | null }
  | { type: 'SET_GENERAL_ERROR'; message: string | null }
  | { type: 'SET_OTP_ERROR'; message: string }
  | {
      type: 'ENTER_OTP'
      phone: string
      secondsLeft: number
      hasPassword: boolean
      isRegistered: boolean
    }
  | { type: 'ENTER_PASSWORD'; phone?: string }
  | { type: 'ENTER_RESET_OTP'; phone: string; secondsLeft: number }
  | { type: 'ENTER_RESET_PASSWORD' }
  | { type: 'ENTER_SET_PASSWORD'; user: AuthUser }
  | { type: 'EDIT_PHONE' }
  | { type: 'OTP_RESENT'; secondsLeft: number }
  | { type: 'TICK_COUNTDOWN' }

export function createInitialAuthFlowState(initialPhone = ''): AuthFlowState {
  return {
    step: 'phone',
    phone: initialPhone,
    otp: '',
    password: '',
    newPassword: '',
    confirmPassword: '',
    hasPassword: false,
    isRegistered: false,
    secondsLeft: 0,
    fieldError: null,
    generalError: null,
    isOtpInvalid: false,
    authenticatedUser: null,
  }
}

export function authFlowReducer(
  state: AuthFlowState,
  action: AuthFlowAction,
): AuthFlowState {
  switch (action.type) {
    case 'SET_PHONE':
      return {
        ...state,
        phone: action.phone,
        fieldError: null,
        generalError: null,
      }

    case 'SET_OTP':
      return {
        ...state,
        otp: action.otp,
        isOtpInvalid: false,
        generalError: null,
      }

    case 'SET_PASSWORD':
      return {
        ...state,
        password: action.password,
        fieldError: null,
        generalError: null,
      }

    case 'SET_NEW_PASSWORD':
      return {
        ...state,
        newPassword: action.value,
        fieldError: null,
        generalError: null,
      }

    case 'SET_CONFIRM_PASSWORD':
      return {
        ...state,
        confirmPassword: action.value,
        fieldError: null,
        generalError: null,
      }

    case 'SET_FIELD_ERROR':
      return {
        ...state,
        fieldError: action.message,
      }

    case 'SET_GENERAL_ERROR':
      return {
        ...state,
        generalError: action.message,
      }

    case 'SET_OTP_ERROR':
      return {
        ...state,
        isOtpInvalid: true,
        generalError: null,
      }

    case 'ENTER_OTP':
      return {
        ...state,
        step: 'otp',
        phone: action.phone,
        otp: '',
        password: '',
        hasPassword: action.hasPassword,
        isRegistered: action.isRegistered,
        secondsLeft: action.secondsLeft,
        fieldError: null,
        generalError: null,
        isOtpInvalid: false,
      }

    case 'ENTER_PASSWORD':
      return {
        ...state,
        step: 'password',
        phone: action.phone ?? state.phone,
        password: '',
        fieldError: null,
        generalError: null,
        isOtpInvalid: false,
      }

    case 'ENTER_RESET_OTP':
      return {
        ...state,
        step: 'reset-otp',
        phone: action.phone,
        otp: '',
        secondsLeft: action.secondsLeft,
        fieldError: null,
        generalError: null,
        isOtpInvalid: false,
      }

    case 'ENTER_RESET_PASSWORD':
      return {
        ...state,
        step: 'reset-password',
        newPassword: '',
        confirmPassword: '',
        secondsLeft: 0,
        fieldError: null,
        generalError: null,
        isOtpInvalid: false,
      }

    case 'ENTER_SET_PASSWORD':
      return {
        ...state,
        step: 'set-password',
        authenticatedUser: action.user,
        newPassword: '',
        confirmPassword: '',
        secondsLeft: 0,
        fieldError: null,
        generalError: null,
        isOtpInvalid: false,
      }

    case 'EDIT_PHONE':
      return {
        ...state,
        step: 'phone',
        otp: '',
        password: '',
        newPassword: '',
        confirmPassword: '',
        secondsLeft: 0,
        fieldError: null,
        generalError: null,
        isOtpInvalid: false,
      }

    case 'OTP_RESENT':
      return {
        ...state,
        otp: '',
        secondsLeft: action.secondsLeft,
        generalError: null,
        isOtpInvalid: false,
      }

    case 'TICK_COUNTDOWN':
      return {
        ...state,
        secondsLeft: state.secondsLeft <= 1 ? 0 : state.secondsLeft - 1,
      }

    default:
      return state
  }
}
