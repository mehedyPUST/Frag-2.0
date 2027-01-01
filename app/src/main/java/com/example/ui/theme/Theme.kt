package com.example.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R

val FragNavyDeep = Color(0xFF040C20)
val FragNavy = Color(0xFF071533)
val FragNavyPanel = Color(0xFF0B1936)
val FragOutline = Color(0xFF091224)
val FragSlateCard = Color(0xFF0F172A)
val FragSky = Color(0xFF38BDF8)
val FragBlue = Color(0xFF0284C7)
val FragBlueDeep = Color(0xFF1D4ED8)
val FragCyan = Color(0xFF22D3EE)
val FragAmber = Color(0xFFFACC15)
val FragAmberWarm = Color(0xFFF59E0B)
val FragOrange = Color(0xFFF97316)
val FragOrangeDeep = Color(0xFFEA580C)
val FragCrimson = Color(0xFFEF4444)
val FragRose = Color(0xFFFB7185)
val FragPink = Color(0xFFF43F8E)
val FragPurple = Color(0xFFC084FC)
val FragViolet = Color(0xFFA855F7)
val FragFuchsia = Color(0xFFE879F9)
val FragEmerald = Color(0xFF34D399)
val FragLime = Color(0xFF84CC16)
val FragGreen = Color(0xFF16A34A)

val DisplayFont = FontFamily(
    Font(R.font.barlow_condensed, FontWeight.SemiBold),
    Font(R.font.barlow_condensed, FontWeight.Bold),
    Font(R.font.barlow_condensed, FontWeight.ExtraBold),
    Font(R.font.barlow_condensed, FontWeight.Black),
)

val BodyFont = FontFamily(
    Font(R.font.plus_jakarta_sans, FontWeight.Normal),
    Font(R.font.plus_jakarta_sans, FontWeight.Medium),
    Font(R.font.plus_jakarta_sans, FontWeight.SemiBold),
    Font(R.font.plus_jakarta_sans, FontWeight.Bold),
)

private val FragColorScheme = darkColorScheme(
    primary = FragAmber,
    onPrimary = FragOutline,
    primaryContainer = FragOrangeDeep,
    onPrimaryContainer = Color.White,
    secondary = FragSky,
    onSecondary = FragOutline,
    secondaryContainer = FragBlueDeep,
    onSecondaryContainer = Color.White,
    tertiary = FragPurple,
    onTertiary = FragOutline,
    background = FragNavy,
    onBackground = Color.White,
    surface = FragNavyPanel,
    onSurface = Color.White,
    surfaceVariant = FragSlateCard,
    onSurfaceVariant = Color(0xFFCBD5E1),
    error = FragCrimson,
    onError = Color.White,
    outline = Color(0xFF334155),
)

val FragTypography = Typography(
    displayLarge = TextStyle(
        fontFamily = DisplayFont,
        fontWeight = FontWeight.Black,
        fontSize = 48.sp,
        lineHeight = 50.sp,
        letterSpacing = 1.sp,
    ),
    displayMedium = TextStyle(
        fontFamily = DisplayFont,
        fontWeight = FontWeight.ExtraBold,
        fontSize = 32.sp,
        lineHeight = 34.sp,
        letterSpacing = 0.8.sp,
    ),
    headlineMedium = TextStyle(
        fontFamily = DisplayFont,
        fontWeight = FontWeight.ExtraBold,
        fontSize = 24.sp,
        lineHeight = 26.sp,
        letterSpacing = 0.5.sp,
    ),
    titleLarge = TextStyle(
        fontFamily = DisplayFont,
        fontWeight = FontWeight.ExtraBold,
        fontSize = 20.sp,
        lineHeight = 22.sp,
        letterSpacing = 0.4.sp,
    ),
    titleMedium = TextStyle(
        fontFamily = DisplayFont,
        fontWeight = FontWeight.Bold,
        fontSize = 16.sp,
        lineHeight = 18.sp,
        letterSpacing = 0.4.sp,
    ),
    bodyMedium = TextStyle(
        fontFamily = BodyFont,
        fontWeight = FontWeight.Medium,
        fontSize = 13.sp,
        lineHeight = 17.sp,
    ),
    bodySmall = TextStyle(
        fontFamily = BodyFont,
        fontWeight = FontWeight.Medium,
        fontSize = 11.sp,
        lineHeight = 14.sp,
    ),
    labelLarge = TextStyle(
        fontFamily = DisplayFont,
        fontWeight = FontWeight.ExtraBold,
        fontSize = 14.sp,
        lineHeight = 16.sp,
        letterSpacing = 0.6.sp,
    ),
    labelSmall = TextStyle(
        fontFamily = DisplayFont,
        fontWeight = FontWeight.Bold,
        fontSize = 10.sp,
        lineHeight = 12.sp,
        letterSpacing = 0.4.sp,
    ),
)

val FragShapes = Shapes(
    small = RoundedCornerShape(8.dp),
    medium = RoundedCornerShape(12.dp),
    large = RoundedCornerShape(18.dp),
    extraLarge = RoundedCornerShape(24.dp),
)

@Composable
fun FraggoTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = FragColorScheme,
        typography = FragTypography,
        shapes = FragShapes,
        content = content,
    )
}
