.class final Landroidx/compose/animation/AnimatedContentKt$DeferredAnimatedContent$3$1;
.super Ljava/lang/Object;
.source "AnimatedContent.kt"

# interfaces
.implements Lkotlin/jvm/functions/Function1;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Landroidx/compose/animation/AnimatedContentKt;->DeferredAnimatedContent(Landroidx/compose/animation/core/DeferredTransition;Landroidx/compose/ui/Modifier;Lkotlin/jvm/functions/Function1;Landroidx/compose/ui/Alignment;Lkotlin/jvm/functions/Function1;Lkotlin/jvm/functions/Function1;Lkotlin/jvm/functions/Function4;Landroidx/compose/runtime/Composer;II)V
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x18
    name = null
.end annotation

.annotation runtime Lkotlin/Metadata;
    k = 0x3
    mv = {
        0x2,
        0x2,
        0x0
    }
    xi = 0x530
.end annotation


# static fields
.field public static final INSTANCE:Landroidx/compose/animation/AnimatedContentKt$DeferredAnimatedContent$3$1;


# direct methods
.method static constructor <clinit>()V
    .locals 1

    new-instance v0, Landroidx/compose/animation/AnimatedContentKt$DeferredAnimatedContent$3$1;

    invoke-direct {v0}, Landroidx/compose/animation/AnimatedContentKt$DeferredAnimatedContent$3$1;-><init>()V

    sput-object v0, Landroidx/compose/animation/AnimatedContentKt$DeferredAnimatedContent$3$1;->INSTANCE:Landroidx/compose/animation/AnimatedContentKt$DeferredAnimatedContent$3$1;

    return-void
.end method

.method constructor <init>()V
    .locals 0

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public bridge synthetic invoke(Ljava/lang/Object;)Ljava/lang/Object;
    .locals 0

    .line 1046
    check-cast p1, Landroidx/compose/animation/AnimatedContentTransitionScope;

    invoke-virtual {p0, p1}, Landroidx/compose/animation/AnimatedContentKt$DeferredAnimatedContent$3$1;->invoke(Landroidx/compose/animation/AnimatedContentTransitionScope;)Ljava/lang/Void;

    move-result-object p0

    return-object p0
.end method

.method public final invoke(Landroidx/compose/animation/AnimatedContentTransitionScope;)Ljava/lang/Void;
    .locals 0
    .annotation system Ldalvik/annotation/Signature;
        value = {
            "(",
            "Landroidx/compose/animation/AnimatedContentTransitionScope<",
            "TS;>;)",
            "Ljava/lang/Void;"
        }
    .end annotation

    const/4 p0, 0x0

    return-object p0
.end method
