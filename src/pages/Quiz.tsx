import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Helmet } from 'react-helmet-async';
import { track } from "@vercel/analytics";
import { QuizFilters } from "@/components/quiz/QuizFilters";
import { QuizQuestion } from "@/components/quiz/QuizQuestion";
import { useQuizData } from "@/hooks/useQuizData";
import { FeedbackDialog } from "@/components/FeedbackDialog";
import { useAuth } from "@/hooks/useAuth";
import { Loader2, Sparkles } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SITE_URL } from '@/lib/seo-constants';

interface Filters {
  subject: string;
  difficulty: string;
  is_official: string;
  assunto: string;
  banca: string;
  prova: string;
}

const initialFilters: Filters = {
  subject: "",
  difficulty: "",
  is_official: "",
  assunto: "",
  banca: "",
  prova: "",
};

const Quiz = () => {
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [score, setScore] = useState(0);

  const { questions, loading, error, fetchQuestions } = useQuizData();
  const { user, loading: authLoading } = useAuth();

  // Espera a sessão resolver antes de buscar: com sessão a query pede também
  // as colunas que só quem tem conta lê (ai_explanation), e quem acabou de
  // entrar precisa que a lista seja refeita.
  useEffect(() => {
    if (authLoading) return;

    fetchQuestions(filters);
    setCurrentQuestionIndex(0);
    setSelectedAnswer(null);
    setAnswered(false);
  }, [filters, user, authLoading]);

  const handleSelectOption = (index: number) => {
    if (answered) return;
    setSelectedAnswer(index);
  };

  // Responder é livre, com ou sem conta: o que exige conta é a explicação da
  // IA, gatilho tratado dentro de QuizQuestion.
  const handleSubmitAnswer = () => {
    if (selectedAnswer === null || answered) return;

    setAnswered(true);
    track('questao_respondida', { logado: Boolean(user) });
    if (selectedAnswer === questions[currentQuestionIndex].correct_answer) {
      setScore(score + 1);
    }
  };

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setSelectedAnswer(null);
      setAnswered(false);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
      setSelectedAnswer(null);
      setAnswered(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Questões de Concursos Públicos por Matéria | Passar Concursos</title>
        <meta name="description" content="Resolva questões de concursos públicos por matéria e dificuldade, com gabarito na hora. Gratuito e sem cadastro." />
        <link rel="canonical" href={`${SITE_URL}/quiz`} />
        
        {/* Open Graph */}
        <meta property="og:title" content="Questões de Concursos Públicos por Matéria" />
        <meta property="og:description" content="Resolva questões de concursos públicos por matéria e dificuldade, com gabarito na hora." />
        <meta property="og:url" content={`${SITE_URL}/quiz`} />
        <meta property="og:type" content="website" />
        
        {/* Twitter */}
        <meta name="twitter:title" content="Questões de Concursos - Passar Concursos" />
        <meta name="twitter:description" content="Resolva questões de concursos públicos por matéria e dificuldade." />
        
        {/* Schema.org - FAQ Page */}
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebPage",
            "name": "Questões de Concursos Públicos",
            "description": "Questões de concursos públicos por matéria e dificuldade",
            "url": `${SITE_URL}/quiz`,
            "breadcrumb": {
              "@type": "BreadcrumbList",
              "itemListElement": [
                {
                  "@type": "ListItem",
                  "position": 1,
                  "name": "Home",
                  "item": `${SITE_URL}`
                },
                {
                  "@type": "ListItem",
                  "position": 2,
                  "name": "Questões",
                  "item": `${SITE_URL}/quiz`
                }
              ]
            }
          })}
        </script>
      </Helmet>
    
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6 md:py-8 pb-24 sm:pb-8">
          <div className="max-w-5xl mx-auto space-y-4 sm:space-y-6">
            
            {/* SEO: Título H1 visível apenas para screen readers */}
            <h1 className="sr-only">Questões de concursos públicos por matéria</h1>
            
            <section aria-label="Filtros de questões">
              <QuizFilters
                filters={filters}
                onFilterChange={setFilters}
                loading={loading}
              />
            </section>
            
            {error && (
              <Alert variant="destructive" role="alert">
                <AlertTitle>Erro</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {loading ? (
              <div className="text-center py-8 sm:py-12" role="status" aria-live="polite">
                <Loader2 className="w-10 h-10 sm:w-12 sm:h-12 animate-spin mx-auto mb-4 text-primary" />
                <p className="text-sm sm:text-base text-muted-foreground">Carregando questões...</p>
              </div>
            ) : questions.length === 0 ? (
              <Alert>
                <AlertTitle>Nenhuma questão encontrada</AlertTitle>
                <AlertDescription>
                  Tente ajustar os filtros ou aguarde enquanto carregamos o conteúdo.
                </AlertDescription>
              </Alert>
            ) : (
              <section aria-label="Questão atual" className="space-y-3 sm:space-y-4">
                <div className="text-xs sm:text-sm text-muted-foreground px-1" role="status" aria-live="polite">
                  Mostrando {currentQuestionIndex + 1} de {questions.length} questões
                </div>
                {!user && (
                  <p className="text-xs sm:text-sm text-muted-foreground px-1">
                    Todas as questões são abertas, sem cadastro.{" "}
                    <Link to="/auth?modo=cadastro" className="text-primary underline">
                      Crie uma conta gratuita
                    </Link>{" "}
                    se quiser fazer anotações nas questões e usar o planner de estudos.
                  </p>
                )}
                
                <QuizQuestion
                  question={questions[currentQuestionIndex]}
                  selectedAnswer={selectedAnswer}
                  answered={answered}
                  onSelectOption={handleSelectOption}
                  onSubmitAnswer={handleSubmitAnswer}
                  onNext={handleNext}
                  onPrevious={handlePrevious}
                  hasPrevious={currentQuestionIndex > 0}
                  hasNext={currentQuestionIndex < questions.length - 1}
                />

                <p className="px-1 text-xs sm:text-sm text-muted-foreground">
                  Achou erro nesta questão ou no gabarito?{" "}
                  <FeedbackDialog
                    contexto={`Questão ${questions[currentQuestionIndex].id}${
                      questions[currentQuestionIndex].prova ? ` (${questions[currentQuestionIndex].prova})` : ""
                    }`}
                  >
                    <button type="button" className="text-primary underline">
                      Avise a gente
                    </button>
                  </FeedbackDialog>
                </p>
              </section>
            )}

          </div>
        </div>
      </div>
    </>
  );
};

export default Quiz;