import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useLocation, Link, Navigate } from 'react-router-dom'
import { useAuth } from '@/hooks/use-auth'
import { resolverDestinoPosAuth } from '@/lib/pos-auth'
import { Loader2, AlertCircle, MailWarning, ArrowLeft } from 'lucide-react'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { extractFieldErrors, getErrorMessage, type FieldErrors } from '@/lib/pocketbase/errors'

function resolvePostAuthRedirect(fromPath?: string): string {
  if (!fromPath) return '/app'
  const normalized = fromPath.trim()
  // Nunca redirecionar para a institucional ("/") nem para login
  if (!normalized || normalized === '/' || normalized === '/login') {
    return '/app'
  }
  // Permitir apenas rotas internas relevantes começando com '/'
  if (!normalized.startsWith('/')) {
    return '/app'
  }
  return normalized
}

/**
 * Usuário já autenticado que abre /login: resolve o portal da lead antes de
 * redirecionar (lead com pagamento pendente vai para /portal-lead).
 */
function RedirecionarJaAutenticado({ fallback }: { fallback: string }) {
  const { user } = useAuth()
  const [destino, setDestino] = useState<string | null>(null)

  useEffect(() => {
    let ativo = true
    resolverDestinoPosAuth(user?.email, fallback).then((dest) => {
      if (ativo) setDestino(dest)
    })
    return () => {
      ativo = false
    }
  }, [user?.email, fallback])

  if (!destino) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#FFFFFF]">
        <Loader2 className="w-6 h-6 animate-spin text-[#0066CC]" aria-label="Redirecionando" />
      </div>
    )
  }
  return <Navigate to={destino} replace />
}

export default function Login() {
  const { signIn, signUp, isAuthenticated, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [emailConflict, setEmailConflict] = useState(false)

  const rawFrom = (location.state as { from?: { pathname: string } })?.from?.pathname
  const targetDestination = resolvePostAuthRedirect(rawFrom)

  // 2) Se um usuário já autenticado acessar /login, redirecionar (portal da lead
  //    quando há pagamento pendente; caso contrário /app, como antes)
  if (!authLoading && isAuthenticated) {
    return <RedirecionarJaAutenticado fallback={targetDestination} />
  }

  const isEmailConflictError = (error: any): boolean => {
    if (error?.status === 409) return true
    const fieldErrs = extractFieldErrors(error)
    if (fieldErrs.email) {
      const msg = fieldErrs.email.toLowerCase()
      if (
        msg.includes('unique') ||
        msg.includes('already') ||
        msg.includes('exist') ||
        msg.includes('cadastr')
      ) {
        return true
      }
    }
    return false
  }

  const getAuthErrorMessage = (error: any): string => {
    if (error?.status === 0) {
      return 'Erro de conexão. Verifique sua internet e tente novamente.'
    }
    if (!isLogin && isEmailConflictError(error)) {
      return 'E-mail já cadastrado. Por favor, tente fazer o login.'
    }
    if (isLogin && (error?.status === 401 || error?.status === 400)) {
      return 'Credenciais inválidas. Verifique seu email e senha.'
    }
    return getErrorMessage(error) || (isLogin ? 'Erro ao entrar.' : 'Erro ao criar conta.')
  }

  const switchMode = () => {
    setIsLogin(!isLogin)
    setFieldErrors({})
    setEmailConflict(false)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!email.trim()) {
      toast.error('Preencha o e-mail.')
      return
    }
    if (!password.trim()) {
      toast.error('Preencha a senha.')
      return
    }
    if (!isLogin && password.length < 8) {
      toast.error('A senha deve ter no mínimo 8 caracteres.')
      return
    }
    setFieldErrors({})
    setEmailConflict(false)
    setSubmitting(true)
    const { error } = isLogin ? await signIn(email, password) : await signUp(email, password)
    setSubmitting(false)
    if (error) {
      setFieldErrors(extractFieldErrors(error))
      if (!isLogin && isEmailConflictError(error)) {
        setEmailConflict(true)
      }
      toast.error(getAuthErrorMessage(error))
      return
    }
    toast.success(isLogin ? 'Bem-vindo!' : 'Conta criada com sucesso!')
    // Portal da lead: lead vinda do Site com pagamento pendente aterrissa no
    // portão de pagamento; demais seguem para o destino de origem / /app.
    const destino = await resolverDestinoPosAuth(email, targetDestination)
    navigate(destino, { replace: true })
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FFFFFF] hex-watermark p-4 relative">
      {/* Botão/Link no topo para retornar à tela institucional */}
      <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-10">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#666666] hover:text-[#0066CC] transition-colors py-1.5 px-2.5 rounded hover:bg-[#F5F5F5]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar</span>
        </Link>
      </div>

      <Card className="w-full max-w-md bg-[#F5F5F5] border border-[#E0E0E0] rounded-[4px] shadow-md">
        <CardHeader className="text-center space-y-4 pb-4">
          <div className="flex justify-center py-2">
            <Link
              to="/"
              className="inline-flex focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0066CC] rounded-sm transition-opacity hover:opacity-90 cursor-pointer"
              title="Voltar para a página inicial"
              aria-label="Voltar para a página inicial"
            >
              <Logo variant="vertical" size="xl" showTagline />
            </Link>
          </div>
          <div>
            <CardTitle className="text-xl font-bold text-[#333333]">
              {isLogin ? 'Acesse sua Conta Executiva' : 'Criar Nova Conta'}
            </CardTitle>
            <CardDescription className="text-xs text-[#808080] mt-1">
              {isLogin
                ? 'Plataforma de Inteligência Estratégica Determinística'
                : 'Inicie sua jornada rumo a uma empresa autogerenciável'}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (emailConflict) setEmailConflict(false)
                }}
                required
              />
              {fieldErrors.email && !emailConflict && (
                <p className="text-sm text-destructive flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {fieldErrors.email}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={isLogin ? undefined : 8}
              />
              {fieldErrors.password && (
                <p className="text-sm text-destructive flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {fieldErrors.password}
                </p>
              )}
              {fieldErrors.passwordConfirm && (
                <p className="text-sm text-destructive flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {fieldErrors.passwordConfirm}
                </p>
              )}
              {!isLogin && (
                <p className="text-xs text-muted-foreground">
                  A senha deve ter no mínimo 8 caracteres.
                </p>
              )}
            </div>
            {emailConflict && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/50 p-3 flex items-start gap-2">
                <MailWarning className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="text-sm text-amber-800 dark:text-amber-200">
                  E-mail já cadastrado. Por favor, tente fazer o login.{' '}
                  <button
                    type="button"
                    onClick={switchMode}
                    className="font-semibold underline hover:no-underline"
                  >
                    Ir para o login
                  </button>
                </div>
              </div>
            )}
            <Button
              type="submit"
              className="w-full bg-[#0066CC] hover:bg-[#22B14C] text-white rounded-[4px] font-medium transition-colors"
              disabled={submitting}
            >
              {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {isLogin ? 'Acessar Plataforma' : 'Criar Conta e Iniciar'}
            </Button>
          </form>
          <div className="mt-3 text-center">
            <Link
              to="/recuperar-senha"
              className="text-xs font-medium text-[#0066CC] hover:text-[#22B14C] underline underline-offset-2 transition-colors py-1.5 px-2 inline-block rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0066CC]"
            >
              Esqueceu a senha?
            </Link>
          </div>
          <div className="text-center mt-4 text-xs text-[#808080]">
            {isLogin ? 'Ainda não tem conta? ' : 'Já tem conta? '}
            <button
              type="button"
              onClick={switchMode}
              className="text-[#0066CC] hover:text-[#22B14C] font-semibold underline underline-offset-2 transition-colors"
            >
              {isLogin ? 'Criar conta' : 'Entrar'}
            </button>
          </div>
          <div className="mt-6 pt-4 border-t border-[#E0E0E0] text-center text-[10px] text-[#808080]">
            C-Level as a Service & Mentorship as a Software
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
