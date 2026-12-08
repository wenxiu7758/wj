.class public final Landroidx/compose/animation/AnimatedContentKt$MutableContentTransform$1;
.super Ljava/lang/Object;
.source "AnimatedContent.kt"

# interfaces
.implements Lkotlin/jvm/functions/Function1;


# annotations
.annotation system Ldalvik/annotation/EnclosingMethod;
    value = Landroidx/compose/animation/AnimatedContentKt;->MutableContentTransform$default(ZZLkotlin/jvm/functions/Function0;Lkotlin/jvm/functions/Function0;Lkotlin/jvm/functions/Function1;ILjava/lang/Object;)Landroidx/compose/animation/MutableContentTransform;
.end annotation

.annotation system Ldalvik/annotation/InnerClass;
    accessFlags = 0x19
    name = null
.end annotation

.annotation system Ldalvik/annotation/Signature;
    value = {
        "Ljava/lang/Object;",
        "Lkotlin/jvm/functions/Function1<",
        "Landroidx/compose/animation/MutableContentTransform;",
        "Lkotlin/Unit;",
        ">;"
    }
.end annotation

.annotation system Ldalvik/annotation/SourceDebugExtension;
    value = "SMAP\nAnimatedContent.kt\nKotlin\n*S Kotlin\n*F\n+ 1 AnimatedContent.kt\nandroidx/compose/animation/AnimatedContentKt$MutableContentTransform$1\n*L\n1#1,1479:1\n*E\n"
.end annotation

.annotation runtime Lkotlin/Metadata;
    k = 0x3
    mv = {
        0x2,
        0x2,
        0x0
    }
    xi = 0x3b0
.end annotation


# static fields
.field public static final INSTANCE:Landroidx/compose/animation/AnimatedContentKt$MutableContentTransform$1;


# direct methods
.method static constructor <clinit>()V
    .locals 1

    new-instance v0, Landroidx/compose/animation/AnimatedContentKt$MutableContentTransform$1;

    invoke-direct {v0}, Landroidx/compose/animation/AnimatedContentKt$MutableContentTransform$1;-><init>()V

    sput-object v0, Landroidx/compose/animation/AnimatedContentKt$MutableContentTransform$1;->INSTANCE:Landroidx/compose/animation/AnimatedContentKt$MutableContentTransform$1;

    return-void
.end method

.method public constructor <init>()V
    .locals 0

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public bridge synthetic invoke(Ljava/lang/Object;)Ljava/lang/Object;
    .locals 0

    .line 881
    check-cast p1, Landroidx/compose/animation/MutableContentTransform;

    invoke-virtual {p0, p1}, Landroidx/compose/animation/AnimatedContentKt$MutableContentTransform$1;->invoke(Landroidx/compose/animation/MutableContentTransform;)V

    sget-object p0, Lkotlin/Unit;->INSTANCE:Lkotlin/Unit;

    return-object p0
.end method

.method public final invoke(Landroidx/compose/animation/MutableContentTransform;)V
    .locals 0

    return-void
.end method
