.class final Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;
.super Ljava/lang/Object;
.source "CapturedAnimatedVisibility.kt"

# interfaces
.implements Landroidx/compose/ui/layout/MeasurePolicy;


# annotations
.annotation system Ldalvik/annotation/SourceDebugExtension;
    value = "SMAP\nCapturedAnimatedVisibility.kt\nKotlin\n*S Kotlin\n*F\n+ 1 CapturedAnimatedVisibility.kt\nandroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy\n+ 2 ListUtils.kt\nandroidx/compose/ui/util/ListUtilsKt\n+ 3 IntSize.kt\nandroidx/compose/ui/unit/IntSizeKt\n+ 4 InlineClassHelper.kt\nandroidx/compose/ui/util/InlineClassHelperKt\n+ 5 IntSize.kt\nandroidx/compose/ui/unit/IntSize\n*L\n1#1,281:1\n151#2,2:282\n35#2,5:284\n153#2:289\n348#2,7:290\n348#2,7:297\n348#2,7:312\n348#2,7:321\n348#2,7:330\n348#2,7:339\n35#2,5:348\n31#3:304\n80#4:305\n85#4:308\n90#4:311\n85#4:320\n90#4:329\n85#4:338\n90#4:347\n62#5:306\n55#5:307\n64#5:309\n60#5:310\n55#5:319\n60#5:328\n55#5:337\n60#5:346\n*S KotlinDebug\n*F\n+ 1 CapturedAnimatedVisibility.kt\nandroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy\n*L\n211#1:282,2\n211#1:284,5\n211#1:289\n212#1:290,7\n213#1:297,7\n242#1:312,7\n253#1:321,7\n264#1:330,7\n275#1:339,7\n222#1:348,5\n214#1:304\n214#1:305\n224#1:308\n224#1:311\n244#1:320\n255#1:329\n266#1:338\n277#1:347\n224#1:306\n224#1:307\n224#1:309\n224#1:310\n244#1:319\n255#1:328\n266#1:337\n277#1:346\n*E\n"
.end annotation

.annotation runtime Lkotlin/Metadata;
    d1 = {
        "\u0000N\n\u0002\u0018\u0002\n\u0002\u0018\u0002\n\u0000\n\u0002\u0018\u0002\n\u0002\u0008\u0005\n\u0002\u0010\u000b\n\u0002\u0008\u0004\n\u0002\u0018\u0002\n\u0002\u0008\u000b\n\u0002\u0018\u0002\n\u0002\u0018\u0002\n\u0000\n\u0002\u0010 \n\u0002\u0018\u0002\n\u0000\n\u0002\u0018\u0002\n\u0002\u0008\u0003\n\u0002\u0010\u0008\n\u0002\u0018\u0002\n\u0002\u0018\u0002\n\u0002\u0008\u0006\u0008\u0002\u0018\u00002\u00020\u0001B\u000f\u0012\u0006\u0010\u0002\u001a\u00020\u0003\u00a2\u0006\u0004\u0008\u0004\u0010\u0005J)\u0010\u0019\u001a\u00020\u001a*\u00020\u001b2\u000c\u0010\u001c\u001a\u0008\u0012\u0004\u0012\u00020\u001e0\u001d2\u0006\u0010\u001f\u001a\u00020 H\u0016\u00a2\u0006\u0004\u0008!\u0010\"J\"\u0010#\u001a\u00020$*\u00020%2\u000c\u0010\u001c\u001a\u0008\u0012\u0004\u0012\u00020&0\u001d2\u0006\u0010\'\u001a\u00020$H\u0016J\"\u0010(\u001a\u00020$*\u00020%2\u000c\u0010\u001c\u001a\u0008\u0012\u0004\u0012\u00020&0\u001d2\u0006\u0010)\u001a\u00020$H\u0016J\"\u0010*\u001a\u00020$*\u00020%2\u000c\u0010\u001c\u001a\u0008\u0012\u0004\u0012\u00020&0\u001d2\u0006\u0010\'\u001a\u00020$H\u0016J\"\u0010+\u001a\u00020$*\u00020%2\u000c\u0010\u001c\u001a\u0008\u0012\u0004\u0012\u00020&0\u001d2\u0006\u0010)\u001a\u00020$H\u0016R\u0011\u0010\u0002\u001a\u00020\u0003\u00a2\u0006\u0008\n\u0000\u001a\u0004\u0008\u0006\u0010\u0007R\u001a\u0010\u0008\u001a\u00020\tX\u0086\u000e\u00a2\u0006\u000e\n\u0000\u001a\u0004\u0008\u0008\u0010\n\"\u0004\u0008\u000b\u0010\u000cR\u0010\u0010\r\u001a\u00020\u000eX\u0082\u000e\u00a2\u0006\u0004\n\u0002\u0010\u000fR$\u0010\u0011\u001a\u00020\u000e2\u0006\u0010\u0010\u001a\u00020\u000e8F@FX\u0086\u000e\u00a2\u0006\u000c\u001a\u0004\u0008\u0012\u0010\u0013\"\u0004\u0008\u0014\u0010\u0015R\u001c\u0010\u0016\u001a\u00020\u000eX\u0086\u000e\u00a2\u0006\u0010\n\u0002\u0010\u000f\u001a\u0004\u0008\u0017\u0010\u0013\"\u0004\u0008\u0018\u0010\u0015\u00a8\u0006,"
    }
    d2 = {
        "Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;",
        "Landroidx/compose/ui/layout/MeasurePolicy;",
        "layer",
        "Landroidx/compose/ui/graphics/layer/GraphicsLayer;",
        "<init>",
        "(Landroidx/compose/ui/graphics/layer/GraphicsLayer;)V",
        "getLayer",
        "()Landroidx/compose/ui/graphics/layer/GraphicsLayer;",
        "isExiting",
        "",
        "()Z",
        "setExiting",
        "(Z)V",
        "_lookaheadSize",
        "Landroidx/compose/ui/unit/IntSize;",
        "J",
        "value",
        "lookaheadSize",
        "getLookaheadSize-YbymL2g",
        "()J",
        "setLookaheadSize-ozmzZPI",
        "(J)V",
        "approachSize",
        "getApproachSize-YbymL2g",
        "setApproachSize-ozmzZPI",
        "measure",
        "Landroidx/compose/ui/layout/MeasureResult;",
        "Landroidx/compose/ui/layout/MeasureScope;",
        "measurables",
        "",
        "Landroidx/compose/ui/layout/Measurable;",
        "constraints",
        "Landroidx/compose/ui/unit/Constraints;",
        "measure-3p2s80s",
        "(Landroidx/compose/ui/layout/MeasureScope;Ljava/util/List;J)Landroidx/compose/ui/layout/MeasureResult;",
        "minIntrinsicWidth",
        "",
        "Landroidx/compose/ui/layout/IntrinsicMeasureScope;",
        "Landroidx/compose/ui/layout/IntrinsicMeasurable;",
        "height",
        "minIntrinsicHeight",
        "width",
        "maxIntrinsicWidth",
        "maxIntrinsicHeight",
        "androidx.compose.animation:animation"
    }
    k = 0x1
    mv = {
        0x2,
        0x2,
        0x0
    }
    xi = 0x30
.end annotation


# instance fields
.field private _lookaheadSize:J

.field private approachSize:J

.field private isExiting:Z

.field private final layer:Landroidx/compose/ui/graphics/layer/GraphicsLayer;


# direct methods
.method public constructor <init>(Landroidx/compose/ui/graphics/layer/GraphicsLayer;)V
    .locals 2

    .line 190
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    iput-object p1, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->layer:Landroidx/compose/ui/graphics/layer/GraphicsLayer;

    .line 192
    invoke-static {}, Landroidx/compose/animation/CapturedAnimatedVisibilityKt;->access$getUnspecifiedSize$p()J

    move-result-wide v0

    iput-wide v0, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->_lookaheadSize:J

    .line 204
    sget-object p1, Landroidx/compose/ui/unit/IntSize;->Companion:Landroidx/compose/ui/unit/IntSize$Companion;

    invoke-virtual {p1}, Landroidx/compose/ui/unit/IntSize$Companion;->getZero-YbymL2g()J

    move-result-wide v0

    iput-wide v0, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->approachSize:J

    return-void
.end method

.method static final measure_3p2s80s$lambda$3(Ljava/util/List;Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;Landroidx/compose/ui/layout/Placeable$PlacementScope;)Lkotlin/Unit;
    .locals 11

    .line 348
    move-object v0, p0

    check-cast v0, Ljava/util/Collection;

    invoke-interface {v0}, Ljava/util/Collection;->size()I

    move-result v0

    const/4 v1, 0x0

    :goto_0
    if-ge v1, v0, :cond_0

    .line 349
    invoke-interface {p0, v1}, Ljava/util/List;->get(I)Ljava/lang/Object;

    move-result-object v2

    .line 350
    move-object v4, v2

    check-cast v4, Landroidx/compose/ui/layout/Placeable;

    .line 222
    iget-object v7, p1, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->layer:Landroidx/compose/ui/graphics/layer/GraphicsLayer;

    const/16 v9, 0x8

    const/4 v10, 0x0

    const/4 v5, 0x0

    const/4 v6, 0x0

    const/4 v8, 0x0

    move-object v3, p2

    invoke-static/range {v3 .. v10}, Landroidx/compose/ui/layout/Placeable$PlacementScope;->placeWithLayer$default(Landroidx/compose/ui/layout/Placeable$PlacementScope;Landroidx/compose/ui/layout/Placeable;IILandroidx/compose/ui/graphics/layer/GraphicsLayer;FILjava/lang/Object;)V

    add-int/lit8 v1, v1, 0x1

    goto :goto_0

    :cond_0
    sget-object p0, Lkotlin/Unit;->INSTANCE:Lkotlin/Unit;

    return-object p0
.end method

.method static final measure_3p2s80s$lambda$4(Landroidx/compose/ui/layout/Placeable$PlacementScope;)Lkotlin/Unit;
    .locals 0

    .line 233
    sget-object p0, Lkotlin/Unit;->INSTANCE:Lkotlin/Unit;

    return-object p0
.end method


# virtual methods
.method public final getApproachSize-YbymL2g()J
    .locals 2

    .line 204
    iget-wide v0, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->approachSize:J

    return-wide v0
.end method

.method public final getLayer()Landroidx/compose/ui/graphics/layer/GraphicsLayer;
    .locals 0

    .line 190
    iget-object p0, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->layer:Landroidx/compose/ui/graphics/layer/GraphicsLayer;

    return-object p0
.end method

.method public final getLookaheadSize-YbymL2g()J
    .locals 4

    .line 195
    iget-wide v0, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->_lookaheadSize:J

    invoke-static {}, Landroidx/compose/animation/CapturedAnimatedVisibilityKt;->access$getUnspecifiedSize$p()J

    move-result-wide v2

    invoke-static {v0, v1, v2, v3}, Landroidx/compose/ui/unit/IntSize;->equals-impl0(JJ)Z

    move-result v0

    if-nez v0, :cond_0

    .line 198
    iget-wide v0, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->_lookaheadSize:J

    return-wide v0

    .line 195
    :cond_0
    new-instance p0, Ljava/lang/IllegalStateException;

    const-string v0, "lookaheadSize accessed before being initialized!"

    invoke-virtual {v0}, Ljava/lang/Object;->toString()Ljava/lang/String;

    move-result-object v0

    invoke-direct {p0, v0}, Ljava/lang/IllegalStateException;-><init>(Ljava/lang/String;)V

    throw p0
.end method

.method public final isExiting()Z
    .locals 0

    .line 191
    iget-boolean p0, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->isExiting:Z

    return p0
.end method

.method public maxIntrinsicHeight(Landroidx/compose/ui/layout/IntrinsicMeasureScope;Ljava/util/List;I)I
    .locals 2
    .annotation system Ldalvik/annotation/Signature;
        value = {
            "(",
            "Landroidx/compose/ui/layout/IntrinsicMeasureScope;",
            "Ljava/util/List<",
            "+",
            "Landroidx/compose/ui/layout/IntrinsicMeasurable;",
            ">;I)I"
        }
    .end annotation

    .line 274
    iget-boolean v0, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->isExiting:Z

    if-nez v0, :cond_3

    .line 339
    invoke-interface {p2}, Ljava/util/List;->isEmpty()Z

    move-result p0

    const/4 p1, 0x0

    if-eqz p0, :cond_0

    return p1

    .line 340
    :cond_0
    invoke-interface {p2, p1}, Ljava/util/List;->get(I)Ljava/lang/Object;

    move-result-object p0

    check-cast p0, Landroidx/compose/ui/layout/IntrinsicMeasurable;

    .line 275
    invoke-interface {p0, p3}, Landroidx/compose/ui/layout/IntrinsicMeasurable;->maxIntrinsicHeight(I)I

    move-result p0

    .line 341
    invoke-static {p2}, Lkotlin/collections/CollectionsKt;->getLastIndex(Ljava/util/List;)I

    move-result p1

    const/4 v0, 0x1

    if-gt v0, p1, :cond_2

    .line 342
    :goto_0
    invoke-interface {p2, v0}, Ljava/util/List;->get(I)Ljava/lang/Object;

    move-result-object v1

    check-cast v1, Landroidx/compose/ui/layout/IntrinsicMeasurable;

    .line 275
    invoke-interface {v1, p3}, Landroidx/compose/ui/layout/IntrinsicMeasurable;->maxIntrinsicHeight(I)I

    move-result v1

    if-le v1, p0, :cond_1

    move p0, v1

    :cond_1
    if-eq v0, p1, :cond_2

    add-int/lit8 v0, v0, 0x1

    goto :goto_0

    :cond_2
    return p0

    .line 277
    :cond_3
    invoke-interface {p1}, Landroidx/compose/ui/layout/IntrinsicMeasureScope;->isLookingAhead()Z

    move-result p1

    const-wide p2, 0xffffffffL

    if-eqz p1, :cond_4

    invoke-virtual {p0}, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->getLookaheadSize-YbymL2g()J

    move-result-wide p0

    :goto_1
    and-long/2addr p0, p2

    long-to-int p0, p0

    return p0

    :cond_4
    iget-wide p0, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->approachSize:J

    goto :goto_1
.end method

.method public maxIntrinsicWidth(Landroidx/compose/ui/layout/IntrinsicMeasureScope;Ljava/util/List;I)I
    .locals 2
    .annotation system Ldalvik/annotation/Signature;
        value = {
            "(",
            "Landroidx/compose/ui/layout/IntrinsicMeasureScope;",
            "Ljava/util/List<",
            "+",
            "Landroidx/compose/ui/layout/IntrinsicMeasurable;",
            ">;I)I"
        }
    .end annotation

    .line 263
    iget-boolean v0, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->isExiting:Z

    if-nez v0, :cond_3

    .line 330
    invoke-interface {p2}, Ljava/util/List;->isEmpty()Z

    move-result p0

    const/4 p1, 0x0

    if-eqz p0, :cond_0

    return p1

    .line 331
    :cond_0
    invoke-interface {p2, p1}, Ljava/util/List;->get(I)Ljava/lang/Object;

    move-result-object p0

    check-cast p0, Landroidx/compose/ui/layout/IntrinsicMeasurable;

    .line 264
    invoke-interface {p0, p3}, Landroidx/compose/ui/layout/IntrinsicMeasurable;->maxIntrinsicWidth(I)I

    move-result p0

    .line 332
    invoke-static {p2}, Lkotlin/collections/CollectionsKt;->getLastIndex(Ljava/util/List;)I

    move-result p1

    const/4 v0, 0x1

    if-gt v0, p1, :cond_2

    .line 333
    :goto_0
    invoke-interface {p2, v0}, Ljava/util/List;->get(I)Ljava/lang/Object;

    move-result-object v1

    check-cast v1, Landroidx/compose/ui/layout/IntrinsicMeasurable;

    .line 264
    invoke-interface {v1, p3}, Landroidx/compose/ui/layout/IntrinsicMeasurable;->maxIntrinsicWidth(I)I

    move-result v1

    if-le v1, p0, :cond_1

    move p0, v1

    :cond_1
    if-eq v0, p1, :cond_2

    add-int/lit8 v0, v0, 0x1

    goto :goto_0

    :cond_2
    return p0

    .line 266
    :cond_3
    invoke-interface {p1}, Landroidx/compose/ui/layout/IntrinsicMeasureScope;->isLookingAhead()Z

    move-result p1

    const/16 p2, 0x20

    if-eqz p1, :cond_4

    invoke-virtual {p0}, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->getLookaheadSize-YbymL2g()J

    move-result-wide p0

    :goto_1
    shr-long/2addr p0, p2

    long-to-int p0, p0

    return p0

    :cond_4
    iget-wide p0, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->approachSize:J

    goto :goto_1
.end method

.method public measure-3p2s80s(Landroidx/compose/ui/layout/MeasureScope;Ljava/util/List;J)Landroidx/compose/ui/layout/MeasureResult;
    .locals 14
    .annotation system Ldalvik/annotation/Signature;
        value = {
            "(",
            "Landroidx/compose/ui/layout/MeasureScope;",
            "Ljava/util/List<",
            "+",
            "Landroidx/compose/ui/layout/Measurable;",
            ">;J)",
            "Landroidx/compose/ui/layout/MeasureResult;"
        }
    .end annotation

    move-object/from16 v0, p2

    .line 210
    iget-boolean v1, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->isExiting:Z

    const-wide v2, 0xffffffffL

    const/16 v4, 0x20

    if-nez v1, :cond_8

    .line 282
    new-instance v1, Ljava/util/ArrayList;

    invoke-interface {v0}, Ljava/util/List;->size()I

    move-result v5

    invoke-direct {v1, v5}, Ljava/util/ArrayList;-><init>(I)V

    .line 284
    move-object v5, v0

    check-cast v5, Ljava/util/Collection;

    invoke-interface {v5}, Ljava/util/Collection;->size()I

    move-result v5

    const/4 v6, 0x0

    move v7, v6

    :goto_0
    if-ge v7, v5, :cond_0

    .line 285
    invoke-interface {v0, v7}, Ljava/util/List;->get(I)Ljava/lang/Object;

    move-result-object v8

    .line 283
    move-object v9, v1

    check-cast v9, Ljava/util/Collection;

    check-cast v8, Landroidx/compose/ui/layout/Measurable;

    move-wide/from16 v10, p3

    .line 211
    invoke-interface {v8, v10, v11}, Landroidx/compose/ui/layout/Measurable;->measure-BRTryo0(J)Landroidx/compose/ui/layout/Placeable;

    move-result-object v8

    .line 283
    invoke-interface {v9, v8}, Ljava/util/Collection;->add(Ljava/lang/Object;)Z

    add-int/lit8 v7, v7, 0x1

    goto :goto_0

    .line 289
    :cond_0
    check-cast v1, Ljava/util/List;

    .line 290
    invoke-interface {v1}, Ljava/util/List;->isEmpty()Z

    move-result v0

    const/4 v5, 0x1

    if-eqz v0, :cond_1

    move v8, v6

    goto :goto_2

    .line 291
    :cond_1
    invoke-interface {v1, v6}, Ljava/util/List;->get(I)Ljava/lang/Object;

    move-result-object v0

    check-cast v0, Landroidx/compose/ui/layout/Placeable;

    .line 212
    invoke-virtual {v0}, Landroidx/compose/ui/layout/Placeable;->getWidth()I

    move-result v0

    .line 292
    invoke-static {v1}, Lkotlin/collections/CollectionsKt;->getLastIndex(Ljava/util/List;)I

    move-result v7

    if-gt v5, v7, :cond_3

    move v8, v5

    .line 293
    :goto_1
    invoke-interface {v1, v8}, Ljava/util/List;->get(I)Ljava/lang/Object;

    move-result-object v9

    check-cast v9, Landroidx/compose/ui/layout/Placeable;

    .line 212
    invoke-virtual {v9}, Landroidx/compose/ui/layout/Placeable;->getWidth()I

    move-result v9

    if-le v9, v0, :cond_2

    move v0, v9

    :cond_2
    if-eq v8, v7, :cond_3

    add-int/lit8 v8, v8, 0x1

    goto :goto_1

    :cond_3
    move v8, v0

    .line 297
    :goto_2
    invoke-interface {v1}, Ljava/util/List;->isEmpty()Z

    move-result v0

    if-nez v0, :cond_6

    .line 298
    invoke-interface {v1, v6}, Ljava/util/List;->get(I)Ljava/lang/Object;

    move-result-object v0

    check-cast v0, Landroidx/compose/ui/layout/Placeable;

    .line 213
    invoke-virtual {v0}, Landroidx/compose/ui/layout/Placeable;->getHeight()I

    move-result v0

    .line 299
    invoke-static {v1}, Lkotlin/collections/CollectionsKt;->getLastIndex(Ljava/util/List;)I

    move-result v6

    if-gt v5, v6, :cond_5

    .line 300
    :goto_3
    invoke-interface {v1, v5}, Ljava/util/List;->get(I)Ljava/lang/Object;

    move-result-object v7

    check-cast v7, Landroidx/compose/ui/layout/Placeable;

    .line 213
    invoke-virtual {v7}, Landroidx/compose/ui/layout/Placeable;->getHeight()I

    move-result v7

    if-le v7, v0, :cond_4

    move v0, v7

    :cond_4
    if-eq v5, v6, :cond_5

    add-int/lit8 v5, v5, 0x1

    goto :goto_3

    :cond_5
    move v6, v0

    :cond_6
    move v9, v6

    int-to-long v5, v8

    shl-long/2addr v5, v4

    int-to-long v10, v9

    and-long/2addr v10, v2

    or-long/2addr v5, v10

    .line 304
    invoke-static {v5, v6}, Landroidx/compose/ui/unit/IntSize;->constructor-impl(J)J

    move-result-wide v2

    .line 216
    invoke-interface {p1}, Landroidx/compose/ui/layout/MeasureScope;->isLookingAhead()Z

    move-result v0

    if-eqz v0, :cond_7

    .line 217
    invoke-virtual {p0, v2, v3}, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->setLookaheadSize-ozmzZPI(J)V

    goto :goto_4

    .line 219
    :cond_7
    iput-wide v2, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->approachSize:J

    .line 222
    :goto_4
    new-instance v11, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy$$ExternalSyntheticLambda0;

    invoke-direct {v11, v1, p0}, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy$$ExternalSyntheticLambda0;-><init>(Ljava/util/List;Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;)V

    const/4 v12, 0x4

    const/4 v13, 0x0

    const/4 v10, 0x0

    move-object v7, p1

    invoke-static/range {v7 .. v13}, Landroidx/compose/ui/layout/MeasureScope;->layout$default(Landroidx/compose/ui/layout/MeasureScope;IILjava/util/Map;Lkotlin/jvm/functions/Function1;ILjava/lang/Object;)Landroidx/compose/ui/layout/MeasureResult;

    move-result-object p0

    return-object p0

    .line 225
    :cond_8
    invoke-interface {p1}, Landroidx/compose/ui/layout/MeasureScope;->isLookingAhead()Z

    move-result v0

    if-eqz v0, :cond_9

    .line 226
    invoke-virtual {p0}, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->getLookaheadSize-YbymL2g()J

    move-result-wide v0

    goto :goto_5

    .line 228
    :cond_9
    iget-wide v0, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->approachSize:J

    :goto_5
    shr-long v4, v0, v4

    long-to-int p0, v4

    and-long/2addr v0, v2

    long-to-int v2, v0

    .line 230
    new-instance v4, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy$$ExternalSyntheticLambda1;

    invoke-direct {v4}, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy$$ExternalSyntheticLambda1;-><init>()V

    const/4 v5, 0x4

    const/4 v6, 0x0

    const/4 v3, 0x0

    move v1, p0

    move-object v0, p1

    invoke-static/range {v0 .. v6}, Landroidx/compose/ui/layout/MeasureScope;->layout$default(Landroidx/compose/ui/layout/MeasureScope;IILjava/util/Map;Lkotlin/jvm/functions/Function1;ILjava/lang/Object;)Landroidx/compose/ui/layout/MeasureResult;

    move-result-object p0

    return-object p0
.end method

.method public minIntrinsicHeight(Landroidx/compose/ui/layout/IntrinsicMeasureScope;Ljava/util/List;I)I
    .locals 2
    .annotation system Ldalvik/annotation/Signature;
        value = {
            "(",
            "Landroidx/compose/ui/layout/IntrinsicMeasureScope;",
            "Ljava/util/List<",
            "+",
            "Landroidx/compose/ui/layout/IntrinsicMeasurable;",
            ">;I)I"
        }
    .end annotation

    .line 252
    iget-boolean v0, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->isExiting:Z

    if-nez v0, :cond_3

    .line 321
    invoke-interface {p2}, Ljava/util/List;->isEmpty()Z

    move-result p0

    const/4 p1, 0x0

    if-eqz p0, :cond_0

    return p1

    .line 322
    :cond_0
    invoke-interface {p2, p1}, Ljava/util/List;->get(I)Ljava/lang/Object;

    move-result-object p0

    check-cast p0, Landroidx/compose/ui/layout/IntrinsicMeasurable;

    .line 253
    invoke-interface {p0, p3}, Landroidx/compose/ui/layout/IntrinsicMeasurable;->minIntrinsicHeight(I)I

    move-result p0

    .line 323
    invoke-static {p2}, Lkotlin/collections/CollectionsKt;->getLastIndex(Ljava/util/List;)I

    move-result p1

    const/4 v0, 0x1

    if-gt v0, p1, :cond_2

    .line 324
    :goto_0
    invoke-interface {p2, v0}, Ljava/util/List;->get(I)Ljava/lang/Object;

    move-result-object v1

    check-cast v1, Landroidx/compose/ui/layout/IntrinsicMeasurable;

    .line 253
    invoke-interface {v1, p3}, Landroidx/compose/ui/layout/IntrinsicMeasurable;->minIntrinsicHeight(I)I

    move-result v1

    if-le v1, p0, :cond_1

    move p0, v1

    :cond_1
    if-eq v0, p1, :cond_2

    add-int/lit8 v0, v0, 0x1

    goto :goto_0

    :cond_2
    return p0

    .line 255
    :cond_3
    invoke-interface {p1}, Landroidx/compose/ui/layout/IntrinsicMeasureScope;->isLookingAhead()Z

    move-result p1

    const-wide p2, 0xffffffffL

    if-eqz p1, :cond_4

    invoke-virtual {p0}, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->getLookaheadSize-YbymL2g()J

    move-result-wide p0

    :goto_1
    and-long/2addr p0, p2

    long-to-int p0, p0

    return p0

    :cond_4
    iget-wide p0, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->approachSize:J

    goto :goto_1
.end method

.method public minIntrinsicWidth(Landroidx/compose/ui/layout/IntrinsicMeasureScope;Ljava/util/List;I)I
    .locals 2
    .annotation system Ldalvik/annotation/Signature;
        value = {
            "(",
            "Landroidx/compose/ui/layout/IntrinsicMeasureScope;",
            "Ljava/util/List<",
            "+",
            "Landroidx/compose/ui/layout/IntrinsicMeasurable;",
            ">;I)I"
        }
    .end annotation

    .line 241
    iget-boolean v0, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->isExiting:Z

    if-nez v0, :cond_3

    .line 312
    invoke-interface {p2}, Ljava/util/List;->isEmpty()Z

    move-result p0

    const/4 p1, 0x0

    if-eqz p0, :cond_0

    return p1

    .line 313
    :cond_0
    invoke-interface {p2, p1}, Ljava/util/List;->get(I)Ljava/lang/Object;

    move-result-object p0

    check-cast p0, Landroidx/compose/ui/layout/IntrinsicMeasurable;

    .line 242
    invoke-interface {p0, p3}, Landroidx/compose/ui/layout/IntrinsicMeasurable;->minIntrinsicWidth(I)I

    move-result p0

    .line 314
    invoke-static {p2}, Lkotlin/collections/CollectionsKt;->getLastIndex(Ljava/util/List;)I

    move-result p1

    const/4 v0, 0x1

    if-gt v0, p1, :cond_2

    .line 315
    :goto_0
    invoke-interface {p2, v0}, Ljava/util/List;->get(I)Ljava/lang/Object;

    move-result-object v1

    check-cast v1, Landroidx/compose/ui/layout/IntrinsicMeasurable;

    .line 242
    invoke-interface {v1, p3}, Landroidx/compose/ui/layout/IntrinsicMeasurable;->minIntrinsicWidth(I)I

    move-result v1

    if-le v1, p0, :cond_1

    move p0, v1

    :cond_1
    if-eq v0, p1, :cond_2

    add-int/lit8 v0, v0, 0x1

    goto :goto_0

    :cond_2
    return p0

    .line 244
    :cond_3
    invoke-interface {p1}, Landroidx/compose/ui/layout/IntrinsicMeasureScope;->isLookingAhead()Z

    move-result p1

    const/16 p2, 0x20

    if-eqz p1, :cond_4

    invoke-virtual {p0}, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->getLookaheadSize-YbymL2g()J

    move-result-wide p0

    :goto_1
    shr-long/2addr p0, p2

    long-to-int p0, p0

    return p0

    :cond_4
    iget-wide p0, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->approachSize:J

    goto :goto_1
.end method

.method public final setApproachSize-ozmzZPI(J)V
    .locals 0

    .line 204
    iput-wide p1, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->approachSize:J

    return-void
.end method

.method public final setExiting(Z)V
    .locals 0

    .line 191
    iput-boolean p1, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->isExiting:Z

    return-void
.end method

.method public final setLookaheadSize-ozmzZPI(J)V
    .locals 0

    .line 201
    iput-wide p1, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->_lookaheadSize:J

    return-void
.end method
