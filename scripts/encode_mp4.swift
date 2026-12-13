import Foundation
import AVFoundation
import CoreGraphics
import ImageIO

let args = CommandLine.arguments
let framesDir = args.count > 1 ? args[1] : "dist/frames"
let outputPath = args.count > 2 ? args[2] : "dist/tablesnap-pro-demo.mp4"

let outputURL = URL(fileURLWithPath: outputPath)
try? FileManager.default.removeItem(at: outputURL)

let width = 1280
let height = 800
let fps: Int32 = 30
let secondsPerStep = 4 // 6 steps * 4s = 24 seconds total video

guard let writer = try? AVAssetWriter(outputURL: outputURL, fileType: .mp4) else {
    fatalError("Failed to create AVAssetWriter")
}

let videoSettings: [String: Any] = [
    AVVideoCodecKey: AVVideoCodecType.h264,
    AVVideoWidthKey: width,
    AVVideoHeightKey: height
]

let writerInput = AVAssetWriterInput(mediaType: .video, outputSettings: videoSettings)
writerInput.expectsMediaDataInRealTime = false

let sourceBufferAttributes: [String: Any] = [
    kCVPixelBufferPixelFormatTypeKey as String: Int(kCVPixelFormatType_32ARGB),
    kCVPixelBufferWidthKey as String: width,
    kCVPixelBufferHeightKey as String: height
]

let adaptor = AVAssetWriterInputPixelBufferAdaptor(
    assetWriterInput: writerInput,
    sourcePixelBufferAttributes: sourceBufferAttributes
)

writer.add(writerInput)
writer.startWriting()
writer.startSession(atSourceTime: .zero)

func loadCGImage(path: String) -> CGImage? {
    let url = URL(fileURLWithPath: path)
    guard let src = CGImageSourceCreateWithURL(url as CFURL, nil) else { return nil }
    return CGImageSourceCreateImageAtIndex(src, 0, nil)
}

func makePixelBuffer(from image: CGImage, pool: CVPixelBufferPool) -> CVPixelBuffer? {
    var pixelBufferOut: CVPixelBuffer?
    let status = CVPixelBufferPoolCreatePixelBuffer(kCFAllocatorDefault, pool, &pixelBufferOut)
    guard status == kCVReturnSuccess, let pixelBuffer = pixelBufferOut else { return nil }

    CVPixelBufferLockBaseAddress(pixelBuffer, [])
    defer { CVPixelBufferUnlockBaseAddress(pixelBuffer, []) }

    guard let context = CGContext(
        data: CVPixelBufferGetBaseAddress(pixelBuffer),
        width: width,
        height: height,
        bitsPerComponent: 8,
        bytesPerRow: CVPixelBufferGetBytesPerRow(pixelBuffer),
        space: CGColorSpaceCreateDeviceRGB(),
        bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue
    ) else { return nil }

    context.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
    return pixelBuffer
}

var frameCount: Int64 = 0
let framesPerStep = Int(fps) * secondsPerStep

for step in 1...6 {
    let imgPath = "\(framesDir)/step-\(step).png"
    guard let cgImg = loadCGImage(path: imgPath),
          let pool = adaptor.pixelBufferPool,
          let pb = makePixelBuffer(from: cgImg, pool: pool) else {
        fatalError("Could not load \(imgPath)")
    }

    for _ in 0..<framesPerStep {
        while !writerInput.isReadyForMoreMediaData {
            Thread.sleep(forTimeInterval: 0.005)
        }
        let presentationTime = CMTimeMake(value: frameCount, timescale: fps)
        adaptor.append(pb, withPresentationTime: presentationTime)
        frameCount += 1
    }
}

writerInput.markAsFinished()
let semaphore = DispatchSemaphore(value: 0)
writer.finishWriting {
    semaphore.signal()
}
semaphore.wait()

print("Successfully encoded MP4 video: \(outputPath) (\(frameCount / Int64(fps))s, \(width)x\(height))")
